/// <reference types="vite/client" />

export type VerifyShotName = 'front' | 'follow' | 'street' | 'aerial';
export type QualityTier = 'low' | 'medium' | 'high';

export interface VerifyCaptureStats {
  shot: VerifyShotName;
  quality: QualityTier;
  calls: number;
  triangles: number;
  state: string;
  thrust: number;
  frame: number;
  heroPos: [number, number, number];
}

export interface VerifyAPI {
  ready: Promise<void>;
  capture(
    shot: VerifyShotName,
    options?: {
      quality?: QualityTier;
      hud?: boolean;
      mobileControls?: boolean;
    },
  ): Promise<VerifyCaptureStats>;
  setQuality(quality: QualityTier): void;
  getStats(): { calls: number; triangles: number; fps: number; quality: QualityTier };
  resume(): void;
}

declare global {
  const __HAS_HERO_VRM__: boolean;
  interface Window {
    __VERIFY__?: VerifyAPI;
  }
}
