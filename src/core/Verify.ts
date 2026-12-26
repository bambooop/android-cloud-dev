import * as THREE from 'three';
import type { QualityTier, VerifyAPI, VerifyCaptureStats, VerifyShotName } from '../vite-env';

export interface VerifyTarget {
  setQuality(tier: QualityTier): void;
  setHudVisible(visible: boolean): void;
  setMobileControlsVisible(visible: boolean): void;
  pauseLoop(): void;
  resumeLoop(): void;
  setInputEnabled(enabled: boolean): void;
  prepareShot(shot: VerifyShotName): {
    state: string;
    thrust: number;
    heroPos: [number, number, number];
  };
  renderWarmupAndFinal(): { calls: number; triangles: number; frame: number };
  getCurrentStats(): { calls: number; triangles: number; fps: number; quality: QualityTier };
}

export interface ShotPreset {
  heroPos: THREE.Vector3;
  heroYaw: number;
  state: 'idle' | 'fly';
  thrust: number;
  simTime: number;
  disableBlink: boolean;
  cameraPos: THREE.Vector3;
  lookTarget: THREE.Vector3;
  fov: number;
}

export const SHOT_PRESETS: Record<VerifyShotName, ShotPreset> = {
  // 1. Hero Front Close-up: graceful 3/4 portrait showing anime face, eyes, bangs, sleek shoulders, sailor collar & ribbon with warm ocean sunset backdrop
  front: {
    heroPos: new THREE.Vector3(0.4, 0, -2.0),
    heroYaw: 0.14,
    state: 'idle',
    thrust: 0,
    simTime: 1.15,
    disableBlink: true,
    cameraPos: new THREE.Vector3(-0.14, 1.4, -3.22),
    lookTarget: new THREE.Vector3(0.38, 1.32, -2.0),
    fov: 36,
  },
  // 2. Hero Back Follow Camera: iconic third-person behind-the-shoulder view of jetpack, twin-tails, street & sunset ocean
  follow: {
    heroPos: new THREE.Vector3(0.8, 0, 2.0),
    heroYaw: 0,
    state: 'idle',
    thrust: 0,
    simTime: 2.4,
    disableBlink: false,
    cameraPos: new THREE.Vector3(0.35, 1.84, 5.45),
    lookTarget: new THREE.Vector3(1.2, 1.25, -2.5),
    fov: 50,
  },
  // 3. Coastal Street Panorama: completely unobstructed wide golden-hour framing of glowing Japanese shops, sakura trees, promenade, glittering sunset ocean & sun disc
  street: {
    heroPos: new THREE.Vector3(0.8, 0, -4.0),
    heroYaw: 0,
    state: 'idle',
    thrust: 0,
    simTime: 4.0,
    disableBlink: false,
    cameraPos: new THREE.Vector3(-1.4, 4.2, 16.0),
    lookTarget: new THREE.Vector3(3.4, 2.8, -22.0),
    fov: 58,
  },
  // 4. Jetpack Aerial Overview: high above the street looking out over coastal town & glowing sunset ocean with twin thrusters blazing
  aerial: {
    heroPos: new THREE.Vector3(-0.8, 10.6, -4.5),
    heroYaw: -0.45,
    state: 'fly',
    thrust: 1.0,
    simTime: 6.2,
    disableBlink: true,
    cameraPos: new THREE.Vector3(-5.0, 13.0, 1.6),
    lookTarget: new THREE.Vector3(2.8, 8.8, -11.0),
    fov: 56,
  },
};

function waitPresentation(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

export function installVerifyHook(
  target: VerifyTarget,
  readyPromise: Promise<void>,
): void {
  const params = new URLSearchParams(window.location.search);
  if (params.get('verify') !== '1') return;

  const api: VerifyAPI = {
    ready: readyPromise,

    async capture(shot, options = {}): Promise<VerifyCaptureStats> {
      await readyPromise;

      target.pauseLoop();
      target.setInputEnabled(false);

      const quality = options.quality ?? 'high';
      target.setQuality(quality);
      target.setHudVisible(options.hud ?? false);
      target.setMobileControlsVisible(options.mobileControls ?? false);

      const prep = target.prepareShot(shot);
      const rendered = target.renderWarmupAndFinal();
      await waitPresentation();

      return {
        shot,
        quality,
        calls: rendered.calls,
        triangles: rendered.triangles,
        state: prep.state,
        thrust: prep.thrust,
        frame: rendered.frame,
        heroPos: prep.heroPos,
      };
    },

    setQuality(quality) {
      target.setQuality(quality);
    },

    getStats() {
      return target.getCurrentStats();
    },

    resume() {
      target.setInputEnabled(true);
      target.resumeLoop();
    },
  };

  window.__VERIFY__ = api;
}
