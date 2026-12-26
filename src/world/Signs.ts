import * as THREE from 'three';

export interface SignAtlasSlot {
  id: string;
  col: number;
  row: number;
  aspect: number;
}

export interface SignAtlasResult {
  diffuse: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
  slots: SignAtlasSlot[];
  dispose: () => void;
}

interface SignSpec {
  id: string;
  title: string;
  subtitle: string;
  bgTop: string;
  bgBottom: string;
  border: string;
  titleColor: string;
  subColor: string;
  accent: string;
  vertical?: boolean;
}

const SIGN_SPECS: SignSpec[] = [
  {
    id: 'cafe',
    title: '夕凪珈琲',
    subtitle: 'YUNAGI COFFEE · OPEN',
    bgTop: '#261b3d',
    bgBottom: '#43254f',
    border: '#ffb86c',
    titleColor: '#fff0d2',
    subColor: '#ffad69',
    accent: '#ff70a6',
  },
  {
    id: 'bookstore',
    title: '星海堂書店',
    subtitle: 'BOOKS & COMICS',
    bgTop: '#16284c',
    bgBottom: '#254275',
    border: '#60f9ff',
    titleColor: '#e8fdff',
    subColor: '#69f7ff',
    accent: '#ffd166',
  },
  {
    id: 'bakery',
    title: '潮風ベーカリー',
    subtitle: 'FRESH MELONPAN',
    bgTop: '#4a2138',
    bgBottom: '#78344c',
    border: '#ffd099',
    titleColor: '#fff6e9',
    subColor: '#ffc98b',
    accent: '#ff8fb8',
  },
  {
    id: 'ramen',
    title: '海辺ラーメン',
    subtitle: 'SHIO & TONKOTSU',
    bgTop: '#3e162a',
    bgBottom: '#6a1f36',
    border: '#ff529b',
    titleColor: '#ffeef5',
    subColor: '#ff7fb8',
    accent: '#ffd470',
  },
  {
    id: 'sakura-mart',
    title: 'さくら商店',
    subtitle: '24H SEASIDE MART',
    bgTop: '#242352',
    bgBottom: '#3c3477',
    border: '#ff96c5',
    titleColor: '#fff3f8',
    subColor: '#ffa8d2',
    accent: '#5df5ff',
  },
  {
    id: 'records',
    title: '渚レコード',
    subtitle: 'CITY POP & VINYL',
    bgTop: '#142b47',
    bgBottom: '#224b6b',
    border: '#5df5ff',
    titleColor: '#e8ffff',
    subColor: '#72f9ff',
    accent: '#ff6ca8',
  },
  {
    id: 'gelato',
    title: '汐彩ジェラート',
    subtitle: 'SEA SALT GELATO',
    bgTop: '#2c1d4c',
    bgBottom: '#4d2b6f',
    border: '#8ef5ff',
    titleColor: '#fff4fb',
    subColor: '#9bf7ff',
    accent: '#ff8eb6',
  },
  {
    id: 'arcade',
    title: '海風ゲーム館',
    subtitle: 'ARCADE & PRIZE',
    bgTop: '#1f1645',
    bgBottom: '#3b1c66',
    border: '#ff58a6',
    titleColor: '#ffeaf5',
    subColor: '#66f9ff',
    accent: '#ffb74d',
  },
];

function drawSignTile(
  ctx: CanvasRenderingContext2D,
  emCtx: CanvasRenderingContext2D,
  spec: SignSpec,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const pad = 22;

  // Diffuse background
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, spec.bgTop);
  grad.addColorStop(1, spec.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Subtle decorative diagonal bands on diffuse
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + pad, y + pad, w - pad * 2, h - pad * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(x + pad, y + pad, w - pad * 2, 34);
  ctx.restore();

  // Subtle glow base on emissive
  emCtx.fillStyle = '#151026';
  emCtx.fillRect(x, y, w, h);

  // Outer neon frame on both diffuse and emissive
  for (const target of [ctx, emCtx]) {
    target.save();
    target.strokeStyle = spec.border;
    target.lineWidth = target === emCtx ? 12 : 10;
    target.shadowColor = spec.border;
    target.shadowBlur = target === emCtx ? 22 : 8;
    target.strokeRect(x + pad, y + pad, w - pad * 2, h - pad * 2);

    // Accent corner badge
    target.fillStyle = spec.accent;
    target.fillRect(x + pad + 18, y + pad + 18, 28, h - (pad + 18) * 2);

    // Main Japanese title
    target.textAlign = 'center';
    target.textBaseline = 'middle';
    target.fillStyle = spec.titleColor;
    target.shadowColor = spec.border;
    target.shadowBlur = target === emCtx ? 20 : 6;
    target.font =
      '700 84px "Noto Sans CJK JP", "Noto Sans CJK SC", "IPAGothic", sans-serif';
    target.fillText(spec.title, x + w * 0.53, y + h * 0.43, w - 135);

    // English / sub line
    target.fillStyle = spec.subColor;
    target.shadowColor = spec.accent;
    target.shadowBlur = target === emCtx ? 12 : 3;
    target.font = '700 32px "Noto Sans CJK JP", system-ui, sans-serif';
    target.fillText(spec.subtitle, x + w * 0.53, y + h * 0.74, w - 140);
    target.restore();
  }
}

export function createSignAtlas(): SignAtlasResult {
  const width = 2048;
  const height = 2048;
  const cols = 2;
  const rows = 4;
  const cellW = width / cols;
  const cellH = height / rows;

  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = width;
  diffCanvas.height = height;
  const diffCtx = diffCanvas.getContext('2d');

  const emCanvas = document.createElement('canvas');
  emCanvas.width = width;
  emCanvas.height = height;
  const emCtx = emCanvas.getContext('2d');

  if (!diffCtx || !emCtx) {
    throw new Error('Failed to create 2D context for signage atlas');
  }

  diffCtx.fillStyle = '#231b3a';
  diffCtx.fillRect(0, 0, width, height);
  emCtx.fillStyle = '#000000';
  emCtx.fillRect(0, 0, width, height);

  const slots: SignAtlasSlot[] = [];

  SIGN_SPECS.forEach((spec, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    drawSignTile(
      diffCtx,
      emCtx,
      spec,
      col * cellW,
      row * cellH,
      cellW,
      cellH,
    );
    slots.push({
      id: spec.id,
      col,
      row,
      aspect: cellW / cellH,
    });
  });

  const diffuse = new THREE.CanvasTexture(diffCanvas);
  diffuse.colorSpace = THREE.SRGBColorSpace;
  diffuse.anisotropy = 4;
  diffuse.needsUpdate = true;

  const emissive = new THREE.CanvasTexture(emCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.anisotropy = 4;
  emissive.needsUpdate = true;

  return {
    diffuse,
    emissive,
    slots,
    dispose: () => {
      diffuse.dispose();
      emissive.dispose();
    },
  };
}

export function applySignAtlasUV(
  geo: THREE.PlaneGeometry,
  col: number,
  row: number,
  cols = 2,
  rows = 4,
): void {
  const uv = geo.attributes.uv;
  const u0 = col / cols + 0.008;
  const u1 = (col + 1) / cols - 0.008;
  const v1 = 1 - row / rows - 0.008;
  const v0 = 1 - (row + 1) / rows + 0.008;

  // PlaneGeometry default UVs: [0,1], [1,1], [0,0], [1,0]
  uv.setXY(0, u0, v1);
  uv.setXY(1, u1, v1);
  uv.setXY(2, u0, v0);
  uv.setXY(3, u1, v0);
  uv.needsUpdate = true;
}
