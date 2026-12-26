import * as THREE from 'three';
import { CameraRig } from '../character/CameraRig';
import { CharacterController } from '../character/Character';
import { InputManager } from '../input/Input';
import { MobileControlsUI } from '../ui/Controls';
import { GameHUD } from '../ui/HUD';
import { CoastalWorld } from '../world/World';
import { FixedLoop } from './Loop';
import { PostFXPipeline } from './PostFX';
import {
  QUALITY_PRESETS,
  detectDefaultQuality,
  isTouchDevice,
  type QualityConfig,
} from './Quality';
import { CoreRenderer } from './Renderer';
import { StatsTracker } from './Stats';
import { SHOT_PRESETS, installVerifyHook } from './Verify';
import type { QualityTier, VerifyShotName } from '../vite-env';

export class Game {
  private readonly scene = new THREE.Scene();
  private readonly coreRenderer: CoreRenderer;
  private readonly cameraRig: CameraRig;
  private readonly postFX: PostFXPipeline;
  private readonly world: CoastalWorld;
  private readonly character: CharacterController;
  private readonly input: InputManager;
  private readonly hud: GameHUD;
  private readonly mobileControls: MobileControlsUI;
  private readonly stats = new StatsTracker();
  private readonly loop: FixedLoop;

  private quality: QualityConfig;
  private lastHudUpdateMs = 0;

  constructor(container: HTMLElement) {
    const initialTier = detectDefaultQuality();
    this.quality = QUALITY_PRESETS[initialTier];
    const touchDefault = isTouchDevice();

    this.coreRenderer = new CoreRenderer(container);
    this.coreRenderer.applyQuality(this.quality);
    this.coreRenderer.resize(window.innerWidth, window.innerHeight);

    this.cameraRig = new CameraRig(
      48,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      this.quality.cameraFar,
    );

    this.world = new CoastalWorld(this.scene, this.quality);
    this.character = new CharacterController(this.scene);
    this.character.setOutlinesEnabled(this.quality.outlineEnabled);

    this.cameraRig.snapToTarget(this.character.position, false);

    this.postFX = new PostFXPipeline(
      this.coreRenderer,
      this.scene,
      this.cameraRig.camera,
      this.quality,
    );

    this.input = new InputManager(this.coreRenderer.canvas);
    this.mobileControls = new MobileControlsUI(
      container,
      this.input.touch,
      touchDefault,
    );

    this.hud = new GameHUD(container, initialTier, touchDefault, {
      onSelectQuality: (tier) => this.setQuality(tier),
      onImportModel: async (file) => {
        await this.character.loadExternalFile(file);
      },
      onToggleTouchControls: (visible) => {
        this.mobileControls.setVisible(visible);
      },
    });

    this.loop = new FixedLoop(
      (dt, simTime) => this.fixedUpdate(dt, simTime),
      (frameDt, simTime) => this.renderFrame(frameDt, simTime),
    );

    window.addEventListener('resize', this.onResize);

    const readyPromise = this.bootstrap();
    installVerifyHook(
      {
        setQuality: (tier) => this.setQuality(tier),
        setHudVisible: (visible) => this.hud.setVisible(visible),
        setMobileControlsVisible: (visible) => {
          this.mobileControls.setVisible(visible);
          this.hud.setTouchToggleState(visible);
        },
        pauseLoop: () => this.loop.pause(),
        resumeLoop: () => {
          this.cameraRig.setManualOverride(false);
          this.loop.resume();
        },
        setInputEnabled: (enabled) => this.input.setEnabled(enabled),
        prepareShot: (shot) => this.prepareVerifyShot(shot),
        renderWarmupAndFinal: () => this.renderWarmupAndFinal(),
        getCurrentStats: () => {
          const snap = this.stats.snapshot();
          return {
            calls: snap.calls,
            triangles: snap.triangles,
            fps: snap.fps,
            quality: this.quality.tier,
          };
        },
      },
      readyPromise,
    );

    this.loop.start();
  }

  private async bootstrap(): Promise<void> {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const statusText = await this.character.initBundledAvatar();
    this.hud.setStatus(statusText);

    // Precompile shaders and warm up composer to avoid first-frame stalls
    if (typeof this.coreRenderer.renderer.compileAsync === 'function') {
      await this.coreRenderer.renderer.compileAsync(
        this.scene,
        this.cameraRig.camera,
      );
    }
    this.world.update(0, this.cameraRig.camera.position, this.character.position);
    this.renderWarmupAndFinal();
  }

  setQuality(tier: QualityTier): void {
    const next = QUALITY_PRESETS[tier];
    this.quality = next;
    this.coreRenderer.applyQuality(next);
    this.cameraRig.setFar(next.cameraFar);
    this.world.applyQuality(next);
    this.character.setOutlinesEnabled(next.outlineEnabled);
    this.postFX.applyQuality(next);
    this.hud.setQuality(tier);
  }

  private fixedUpdate(dt: number, simTime: number): void {
    const snap = this.input.sample();
    if (snap.resetCamera) {
      this.cameraRig.resetBehind(this.character.facingYaw);
    }
    this.cameraRig.applyInput(snap.lookDeltaX, snap.lookDeltaY, snap.zoomDelta);

    this.character.update(
      dt,
      simTime,
      snap,
      this.cameraRig.yaw,
      this.world.collision,
    );

    this.cameraRig.update(
      dt,
      this.character.position,
      this.character.state === 'fly',
    );
  }

  private renderFrame(frameDt: number, simTime: number): void {
    this.world.update(
      simTime,
      this.cameraRig.camera.position,
      this.character.position,
    );

    this.stats.beginFrame(this.coreRenderer.renderer);
    this.postFX.render();
    this.stats.endFrame(this.coreRenderer.renderer, frameDt);

    const now = performance.now();
    if (now - this.lastHudUpdateMs >= 200) {
      this.lastHudUpdateMs = now;
      this.hud.updateStats(this.stats.snapshot());
    }
  }

  private prepareVerifyShot(shot: VerifyShotName): {
    state: string;
    thrust: number;
    heroPos: [number, number, number];
  } {
    const preset = SHOT_PRESETS[shot];
    this.loop.resetSimTime(preset.simTime);

    this.character.resetForVerify(
      preset.heroPos,
      preset.heroYaw,
      preset.state,
      preset.thrust,
      preset.simTime,
      preset.disableBlink,
    );

    // Adjust camera distance subtly on narrow portrait viewports so hero stays nicely framed
    const camPos = preset.cameraPos.clone();
    const aspect = this.cameraRig.camera.aspect;
    if (aspect < 0.8) {
      const offset = camPos.clone().sub(preset.lookTarget);
      offset.multiplyScalar(1.22);
      camPos.copy(preset.lookTarget).add(offset);
    }

    this.cameraRig.setManualPose(camPos, preset.lookTarget, preset.fov);
    this.world.update(
      preset.simTime,
      this.cameraRig.camera.position,
      this.character.position,
    );

    return {
      state: this.character.state,
      thrust: this.character.jetThrust,
      heroPos: [
        this.character.position.x,
        this.character.position.y,
        this.character.position.z,
      ],
    };
  }

  private renderWarmupAndFinal(): {
    calls: number;
    triangles: number;
    frame: number;
  } {
    const simTime = this.loop.getSimTime();
    // Two warm-up renders + one final measured render without advancing simulation
    this.renderFrame(1 / 60, simTime);
    this.renderFrame(1 / 60, simTime);
    this.renderFrame(1 / 60, simTime);
    const snap = this.stats.snapshot();
    this.hud.updateStats(snap);
    return {
      calls: snap.calls,
      triangles: snap.triangles,
      frame: snap.frameCount,
    };
  }

  private readonly onResize = (): void => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.coreRenderer.resize(w, h);
    this.cameraRig.setAspect(w, h);
    this.postFX.resize(w, h);
  };

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    this.loop.stop();
    this.input.dispose();
    this.mobileControls.dispose();
    this.hud.dispose();
    this.character.dispose();
    this.world.dispose();
    this.postFX.dispose();
    this.coreRenderer.dispose();
  }
}
