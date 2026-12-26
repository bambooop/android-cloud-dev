import * as THREE from 'three';
import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
import type { CoreRenderer } from './Renderer';
import type { QualityConfig } from './Quality';

export class PostFXPipeline {
  private readonly core: CoreRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private width = 1;
  private height = 1;
  private currentQuality: QualityConfig | null = null;

  constructor(
    core: CoreRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    initialQuality: QualityConfig,
  ) {
    this.core = core;
    this.scene = scene;
    this.camera = camera;
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.rebuild(initialQuality);
  }

  applyQuality(quality: QualityConfig): void {
    this.rebuild(quality);
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.composer?.setSize(this.width, this.height, false);
  }

  render(): void {
    if (this.composer) {
      this.composer.render();
    } else {
      this.core.renderer.render(this.scene, this.camera);
    }
  }

  private rebuild(quality: QualityConfig): void {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    this.currentQuality = quality;

    const useHalfFloat = this.core.supportsHalfFloatRenderTarget;
    const msaa = useHalfFloat
      ? Math.min(quality.msaa, this.core.maxSamples)
      : 0;

    const composer = new EffectComposer(this.core.renderer, {
      frameBufferType: useHalfFloat
        ? THREE.HalfFloatType
        : THREE.UnsignedByteType,
      multisampling: msaa,
    });

    composer.addPass(new RenderPass(this.scene, this.camera));

    const toneMapping = new ToneMappingEffect({
      mode: ToneMappingMode.ACES_FILMIC,
    });

    if (quality.bloomEnabled && useHalfFloat) {
      const bloom = new BloomEffect({
        blendFunction: BlendFunction.ADD,
        luminanceThreshold: 1.05,
        luminanceSmoothing: 0.2,
        intensity: quality.bloomIntensity,
        mipmapBlur: true,
        radius: quality.bloomRadius,
        levels: quality.bloomLevels,
      });
      composer.addPass(new EffectPass(this.camera, bloom, toneMapping));
    } else {
      composer.addPass(new EffectPass(this.camera, toneMapping));
    }

    composer.setSize(this.width, this.height, false);
    this.composer = composer;
  }

  getQuality(): QualityConfig | null {
    return this.currentQuality;
  }

  dispose(): void {
    this.composer?.dispose();
    this.composer = null;
  }
}
