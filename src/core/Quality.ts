import type { QualityTier } from '../vite-env';

export interface QualityConfig {
  tier: QualityTier;
  label: string;
  dprCap: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  msaa: number;
  bloomEnabled: boolean;
  bloomLevels: number;
  bloomIntensity: number;
  bloomRadius: number;
  outlineEnabled: boolean;
  sakuraDensity: number;
  petalCount: number;
  cameraFar: number;
  fogNear: number;
  fogFar: number;
  drawCallBudget: number;
}

export const QUALITY_PRESETS: Record<QualityTier, QualityConfig> = {
  low: {
    tier: 'low',
    label: '低画质',
    dprCap: 1.0,
    shadowsEnabled: false,
    shadowMapSize: 512,
    msaa: 0,
    bloomEnabled: false,
    bloomLevels: 0,
    bloomIntensity: 0,
    bloomRadius: 0,
    outlineEnabled: true,
    sakuraDensity: 0.45,
    petalCount: 48,
    cameraFar: 190,
    fogNear: 52,
    fogFar: 185,
    drawCallBudget: 60,
  },
  medium: {
    tier: 'medium',
    label: '中画质',
    dprCap: 1.5,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    msaa: 0,
    bloomEnabled: true,
    bloomLevels: 3,
    bloomIntensity: 0.44,
    bloomRadius: 0.62,
    outlineEnabled: true,
    sakuraDensity: 0.75,
    petalCount: 128,
    cameraFar: 280,
    fogNear: 68,
    fogFar: 265,
    drawCallBudget: 100,
  },
  high: {
    tier: 'high',
    label: '高画质',
    dprCap: 2.0,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    msaa: 4,
    bloomEnabled: true,
    bloomLevels: 5,
    bloomIntensity: 0.52,
    bloomRadius: 0.68,
    outlineEnabled: true,
    sakuraDensity: 1.0,
    petalCount: 240,
    cameraFar: 380,
    fogNear: 82,
    fogFar: 320,
    drawCallBudget: 150,
  },
};

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

export function detectDefaultQuality(): QualityTier {
  if (typeof window === 'undefined') return 'high';
  const mobile = isTouchDevice() || window.innerWidth < 900;
  if (!mobile) return 'high';
  const cores = navigator.hardwareConcurrency ?? 4;
  return cores <= 4 ? 'low' : 'medium';
}
