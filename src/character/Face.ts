import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE } from '../world/Palette';
import { loft } from './Toon';

// Height, half width, front depth and rear depth in millimetres, relative to the head pivot.
const skull = [
  [-117.5, 0, 57, -57], [-116, 13, 65, -44], [-112, 24, 72, -28],
  [-106, 36, 77, -8], [-98, 48, 83, 17], [-88, 60, 87, 40],
  [-77, 71, 91, 58], [-65, 81, 94, 72], [-53, 88, 96, 83],
  [-40, 92, 97, 91], [-27, 94, 98, 97], [-13, 96, 99, 102],
  [0, 97, 99, 105], [14, 97.5, 98, 106], [28, 97, 96, 105],
  [42, 95, 92, 102], [55, 91, 86, 97], [68, 84, 78, 89],
  [80, 75, 68, 79], [90, 65, 58, 68], [99, 54, 47, 56],
  [107, 42, 35, 43], [113, 28, 22, 31], [116, 16, 10, 18], [117.5, 0, -4, 4],
];

export function createAnimeHeadGeometry(): THREE.BufferGeometry {
  const uv: number[] = [];
  const geometry = loft(skull.length, 40, (r, a) => {
    const [y, width, front, back] = skull[r];
    const x = width * Math.sin(a), c = Math.cos(a);
    const center = (back - front) / 2;
    const z = center - (front + back) * 0.5 * (c > 0 ? c * (1.36 - 0.36 * c * c) : c);
    // Camera at -Z sees +X on screen left. Reserve half the texture for each expression.
    const u = c >= 0 ? 0.5 - x / 216 : (x > 0 ? 0.015 : 0.985);
    uv.push(u * 0.5, y / 240 + 0.5);
    return [x / 1000, y / 1000, z / 1000];
  });
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geometry;
}

type Canvas = CanvasRenderingContext2D;

function oval(ctx: Canvas, x: number, y: number, rx: number, ry: number,
  paint: string | CanvasGradient, tilt = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  ctx.fillStyle = paint;
  ctx.fill();
}

function eye(ctx: Canvas, side: number, closed: boolean) {
  ctx.save();
  ctx.translate(256 + side * 88, 304);
  ctx.scale(side, 1);
  const ink = '#321c39';
  ctx.fillStyle = '#633a50';
  ctx.fill(new Path2D('M-45 -69 Q-6 -98 46 -71 Q-4 -85 -38 -64 Z'));
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ce817e';
  ctx.stroke(new Path2D('M-39 -44 Q1 -65 38 -48'));
  if (closed) {
    ctx.fillStyle = ink;
    ctx.fill(new Path2D('M-55 15 Q-5 -30 51 -3 L67 -10 L56 3 L65 6 L50 9 Q0 -16 -55 15'));
    ctx.restore();
    return;
  }

  const shape = new Path2D('M-56 -6 C-36 -53 29 -57 54 -24 C70 40 5 61 -39 31 Q-55 21 -56 -6');
  ctx.save();
  ctx.clip(shape);
  const white = ctx.createLinearGradient(0, -38, 0, 22);
  white.addColorStop(0, '#d1bcd4');
  white.addColorStop(0.55, '#fff8ff');
  oval(ctx, 0, 0, 90, 80, white);
  const iris = ctx.createLinearGradient(0, -24, 0, 42);
  iris.addColorStop(0, '#173E73');
  iris.addColorStop(0.62, PALETTE.eyes);
  iris.addColorStop(1, '#8CF7FF');
  oval(ctx, -4, -4, 41, 49, '#202045');
  oval(ctx, -4, -5, 36, 46, iris);
  oval(ctx, -4, -7, 18, 30, '#151333');
  ctx.strokeStyle = '#bffffd';
  ctx.lineWidth = 4;
  ctx.stroke(new Path2D('M-25 23 Q-7 43 17 24'));
  for (const x of [-26, 21]) oval(ctx, x, 13, 3, 6, '#7efaff', x * -0.022);
  oval(ctx, -4 - side * 16, -19, 11, 14, '#ffffff', side * 0.4);
  oval(ctx, -4 + side * 19, 17, 6, 6, '#ffffff');
  ctx.restore();
  ctx.fillStyle = ink;
  ctx.fill(new Path2D('M-57 -2 C-48 -42 10 -66 48 -39 L68 -47 L59 -33 L74 -34 L60 -21 Q64 -5 55 12 C54 -49 -27 -49 -57 -2'));
  ctx.strokeStyle = '#603049';
  ctx.lineWidth = 3;
  ctx.stroke(new Path2D('M18 40 Q45 34 52 18 M44 29 L52 31'));
  ctx.restore();
}

function faceSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  for (let frame = 0; frame < 2; frame++) {
    ctx.save();
    ctx.translate(frame * 512, 0);
    const skin = ctx.createLinearGradient(0, 120, 0, 512);
    skin.addColorStop(0, PALETTE.skinShadow);
    skin.addColorStop(0.38, PALETTE.skin);
    skin.addColorStop(0.73, '#ffe2d1');
    skin.addColorStop(1, PALETTE.skin);
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 512, 512);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(256 + 119 * side, 366);
      ctx.scale(1, 0.52);
      const blush = ctx.createRadialGradient(0, 0, 3, 0, 0, 78);
      blush.addColorStop(0, '#ff647697');
      blush.addColorStop(1, '#ff728600');
      oval(ctx, 0, 0, 78, 78, blush);
      ctx.restore();
      ctx.strokeStyle = '#eb6a7980';
      ctx.lineWidth = 3;
      for (const dx of [-12, 0, 12]) {
        const x = 256 + 118 * side + dx;
        ctx.beginPath(); ctx.moveTo(x, 371); ctx.lineTo(x + 6, 361); ctx.stroke();
      }
      eye(ctx, side, frame === 1);
    }
    oval(ctx, 255, 370, 4, 3, '#d6897c', -0.35);
    ctx.strokeStyle = '#b4465b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke(new Path2D('M225 406 Q255 429 287 405'));
    oval(ctx, 256, 424, 12, 3, '#f49290a0');
    ctx.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function createAnimeFace(skinToonGradient: THREE.DataTexture) {
  const group = new THREE.Group();
  const map = faceSheet();
  const material = new THREE.MeshToonMaterial({
    map, gradientMap: skinToonGradient, emissive: '#3a1d24', emissiveIntensity: 0.14,
  });
  const parts = [createAnimeHeadGeometry()];
  for (const side of [-1, 1]) {
    for (const inner of [false, true]) {
      const ear = new THREE.SphereGeometry(1, 14, 10);
      if (inner) ear.scale(0.008, 0.015, 0.008);
      else ear.scale(0.014, 0.024, 0.012);
      ear.rotateZ(-side * 0.23).translate(side * 0.095, -0.041, inner ? -0.009 : 0);
      const uv = ear.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.015, inner ? 0.79 : 0.45);
      parts.push(ear);
    }
  }
  const headMesh = new THREE.Mesh(mergeGeometries(parts), material);
  headMesh.name = 'Face';
  headMesh.castShadow = true;
  group.add(headMesh);
  for (const part of parts) part.dispose();
  return {
    group, headMesh,
    setBlink(closed: boolean) { map.offset.x = closed ? 0.5 : 0; },
    dispose() {
      group.removeFromParent();
      headMesh.geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
