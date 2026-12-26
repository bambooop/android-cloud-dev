import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { applySignAtlasUV, createSignAtlas, type SignAtlasResult } from './Signs';
import { PALETTE, color } from './Palette';
import type { WorldCollision } from './Collision';

interface ShopDefinition {
  z: number;
  width: number; // along Z
  depth: number; // along X
  height: number;
  wallColor: string;
  trimColor: string;
  awningColor: string;
  signIndex: number;
  verticalSignIndex: number;
  hasBalcony: boolean;
  hasVending: boolean;
}

const SHOP_LAYOUT: ShopDefinition[] = [
  { z: -74, width: 10.2, depth: 7.4, height: 8.6, wallColor: '#f7dfd4', trimColor: '#564d78', awningColor: '#ff749e', signIndex: 7, verticalSignIndex: 0, hasBalcony: true, hasVending: false },
  { z: -62, width: 9.8, depth: 7.2, height: 7.2, wallColor: '#fcead9', trimColor: '#415580', awningColor: '#48c9d4', signIndex: 5, verticalSignIndex: 1, hasBalcony: false, hasVending: true },
  { z: -50, width: 10.6, depth: 7.6, height: 9.4, wallColor: '#f0dfee', trimColor: '#664a78', awningColor: '#ff9b6a', signIndex: 6, verticalSignIndex: 2, hasBalcony: true, hasVending: false },
  { z: -38, width: 10.0, depth: 7.2, height: 6.8, wallColor: '#fbe4d8', trimColor: '#4c3e68', awningColor: '#ff6495', signIndex: 3, verticalSignIndex: 4, hasBalcony: false, hasVending: true },
  { z: -26, width: 10.4, depth: 7.4, height: 8.8, wallColor: '#f4ece3', trimColor: '#3a4c78', awningColor: '#5982e8', signIndex: 1, verticalSignIndex: 5, hasBalcony: true, hasVending: false },
  { z: -14, width: 10.2, depth: 7.6, height: 7.6, wallColor: '#ffe7d9', trimColor: '#66415c', awningColor: '#ff8a63', signIndex: 2, verticalSignIndex: 0, hasBalcony: true, hasVending: true },
  { z: -2, width: 10.6, depth: 7.4, height: 8.4, wallColor: '#fff0e6', trimColor: '#3f3863', awningColor: '#ff6b98', signIndex: 0, verticalSignIndex: 3, hasBalcony: true, hasVending: false },
  { z: 10, width: 10.0, depth: 7.2, height: 6.6, wallColor: '#e9effc', trimColor: '#36547a', awningColor: '#3bc9d6', signIndex: 4, verticalSignIndex: 6, hasBalcony: false, hasVending: true },
  { z: 22, width: 10.4, depth: 7.6, height: 9.2, wallColor: '#f7e1ec', trimColor: '#594270', awningColor: '#ff9266', signIndex: 5, verticalSignIndex: 7, hasBalcony: true, hasVending: false },
  { z: 34, width: 10.2, depth: 7.2, height: 7.4, wallColor: '#fdf0df', trimColor: '#4f3f69', awningColor: '#ff6292', signIndex: 3, verticalSignIndex: 2, hasBalcony: false, hasVending: true },
  { z: 46, width: 10.4, depth: 7.5, height: 8.6, wallColor: '#f0e7f8', trimColor: '#3b4f7c', awningColor: '#5780e6', signIndex: 1, verticalSignIndex: 4, hasBalcony: true, hasVending: false },
  { z: 58, width: 10.0, depth: 7.3, height: 7.0, wallColor: '#fce5d4', trimColor: '#5f4362', awningColor: '#44cad4', signIndex: 6, verticalSignIndex: 0, hasBalcony: false, hasVending: false },
  { z: 70, width: 10.4, depth: 7.4, height: 8.8, wallColor: '#f7e3ea', trimColor: '#483b68', awningColor: '#ff8e61', signIndex: 7, verticalSignIndex: 5, hasBalcony: true, hasVending: true },
];

function createShopWindowTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm cozy anime shop interior gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#ffe8b8');
  grad.addColorStop(0.55, '#ffc686');
  grad.addColorStop(1, '#d98a6c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle wooden shelves / interior silhouette
  ctx.fillStyle = 'rgba(78, 42, 64, 0.24)';
  ctx.fillRect(16, 155, w - 32, 16);
  ctx.fillRect(24, 196, w - 48, 42);
  // Hanging café pendant lamps
  ctx.strokeStyle = 'rgba(65, 38, 62, 0.45)';
  ctx.lineWidth = 3;
  for (const lx of [72, 184]) {
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, 54);
    ctx.stroke();
    ctx.fillStyle = '#fff9df';
    ctx.beginPath();
    ctx.arc(lx, 62, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Diagonal sunset glass reflection streak
  ctx.fillStyle = 'rgba(255, 250, 240, 0.26)';
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(84, 0);
  ctx.lineTo(18, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Crisp timber window mullions
  ctx.strokeStyle = '#3f3254';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 0);
  ctx.lineTo(w * 0.5, h);
  ctx.moveTo(0, h * 0.62);
  ctx.lineTo(w, h * 0.62);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeColoredGeo(
  geo: THREE.BufferGeometry,
  hex: string,
  matrix: THREE.Matrix4,
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(matrix);
  const count = g.attributes.position.count;
  const c = color(hex);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export class CoastalShops {
  readonly group = new THREE.Group();
  private readonly signAtlas: SignAtlasResult;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(scene: THREE.Scene, collision: WorldCollision) {
    this.group.name = 'CoastalShops';
    this.signAtlas = createSignAtlas();
    const shopWinTex = createShopWindowTexture();

    const wallGeos: THREE.BufferGeometry[] = [];
    const glowWinGeos: THREE.BufferGeometry[] = [];
    const signBoardGeos: THREE.BufferGeometry[] = [];
    const neonTrimGeos: THREE.BufferGeometry[] = [];

    const mat4 = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const euler = new THREE.Euler();

    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    const pushColoredBox = (
      target: THREE.BufferGeometry[],
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
      hex: string,
      rx = 0,
      ry = 0,
      rz = 0,
    ) => {
      pos.set(x, y, z);
      euler.set(rx, ry, rz);
      quat.setFromEuler(euler);
      scale.set(sx, sy, sz);
      mat4.compose(pos, quat, scale);
      target.push(makeColoredGeo(unitBox, hex, mat4));
    };

    const frontFaceX = -8.6;

    for (const shop of SHOP_LAYOUT) {
      const centerX = frontFaceX - shop.depth * 0.5;
      const baseY = 0.14;

      // Register shop building collider
      collision.addBox({
        minX: frontFaceX - shop.depth,
        maxX: frontFaceX + 0.15,
        minZ: shop.z - shop.width * 0.5,
        maxZ: shop.z + shop.width * 0.5,
        maxY: shop.height + 1.0,
      });

      // Main building mass
      pushColoredBox(
        wallGeos,
        centerX,
        baseY + shop.height * 0.5,
        shop.z,
        shop.depth,
        shop.height,
        shop.width - 0.55,
        shop.wallColor,
      );

      // Rooftop parapet trim + AC/penthouse accent
      pushColoredBox(
        wallGeos,
        centerX + 0.08,
        baseY + shop.height + 0.24,
        shop.z,
        shop.depth + 0.25,
        0.48,
        shop.width - 0.35,
        shop.trimColor,
      );
      pushColoredBox(
        wallGeos,
        centerX - 0.6,
        baseY + shop.height + 0.85,
        shop.z + 1.4,
        2.1,
        0.9,
        2.4,
        '#d7cbd9',
      );

      // Ground-floor dark frame recess + warm glowing shopfront windows
      pushColoredBox(
        wallGeos,
        frontFaceX + 0.04,
        baseY + 1.65,
        shop.z,
        0.16,
        3.2,
        shop.width - 1.2,
        shop.trimColor,
      );

      // Left & right warm textured interior storefront glass
      pushColoredBox(
        glowWinGeos,
        frontFaceX + 0.11,
        baseY + 1.55,
        shop.z - 2.1,
        0.08,
        2.3,
        3.3,
        '#fff0d8',
      );
      pushColoredBox(
        glowWinGeos,
        frontFaceX + 0.11,
        baseY + 1.55,
        shop.z + 2.1,
        0.08,
        2.3,
        3.3,
        '#fff4de',
      );

      // Slanted anime shop awning
      pushColoredBox(
        wallGeos,
        frontFaceX + 0.68,
        baseY + 3.22,
        shop.z,
        1.45,
        0.18,
        shop.width - 1.0,
        shop.awningColor,
        0,
        0,
        -0.28,
      );
      // White decorative awning valance
      pushColoredBox(
        wallGeos,
        frontFaceX + 1.32,
        baseY + 2.94,
        shop.z,
        0.08,
        0.24,
        shop.width - 1.02,
        '#fff6f0',
      );

      // Upper floor windows + optional balcony
      const upperWindowY = baseY + 5.1;
      for (const dz of [-2.4, 0, 2.4]) {
        pushColoredBox(
          wallGeos,
          frontFaceX + 0.05,
          upperWindowY,
          shop.z + dz,
          0.14,
          1.75,
          1.45,
          shop.trimColor,
        );
        pushColoredBox(
          glowWinGeos,
          frontFaceX + 0.1,
          upperWindowY,
          shop.z + dz,
          0.08,
          1.45,
          1.15,
          dz === 0 ? '#ffd7a6' : '#d2e2ff',
        );
      }

      if (shop.hasBalcony) {
        pushColoredBox(
          wallGeos,
          frontFaceX + 0.45,
          baseY + 4.18,
          shop.z,
          0.88,
          0.14,
          shop.width - 2.0,
          '#efe5ec',
        );
        pushColoredBox(
          wallGeos,
          frontFaceX + 0.86,
          baseY + 4.62,
          shop.z,
          0.07,
          0.76,
          shop.width - 2.0,
          shop.trimColor,
        );
      }

      // Main horizontal shop sign backing box
      const signY = baseY + 3.88;
      pushColoredBox(
        wallGeos,
        frontFaceX + 0.24,
        signY,
        shop.z,
        0.24,
        1.32,
        4.95,
        '#292040',
      );

      // Horizontal sign face (mapped into 2048x2048 atlas)
      const hSlot = this.signAtlas.slots[shop.signIndex % this.signAtlas.slots.length];
      const hSignGeo = new THREE.PlaneGeometry(4.8, 1.2);
      applySignAtlasUV(hSignGeo, hSlot.col, hSlot.row);
      hSignGeo.rotateY(Math.PI / 2);
      hSignGeo.translate(frontFaceX + 0.37, signY, shop.z);
      signBoardGeos.push(hSignGeo);

      // Projecting anime side-sign mounted cleanly above balcony height (zero overlap!)
      const vSlot =
        this.signAtlas.slots[shop.verticalSignIndex % this.signAtlas.slots.length];
      const projX = frontFaceX + 1.18;
      const projY = baseY + 5.75;
      const projZ = shop.z + shop.width * 0.42;

      pushColoredBox(wallGeos, frontFaceX + 0.55, projY, projZ, 1.1, 0.08, 0.08, '#3b3358');
      pushColoredBox(wallGeos, projX, projY, projZ, 1.85, 0.96, 0.16, '#231b3a');
      // Both sides of projecting sign
      const pFront = new THREE.PlaneGeometry(1.76, 0.86);
      applySignAtlasUV(pFront, vSlot.col, vSlot.row);
      pFront.translate(projX, projY, projZ + 0.09);
      signBoardGeos.push(pFront);

      const pBack = new THREE.PlaneGeometry(1.76, 0.86);
      applySignAtlasUV(pBack, vSlot.col, vSlot.row);
      pBack.rotateY(Math.PI);
      pBack.translate(projX, projY, projZ - 0.09);
      signBoardGeos.push(pBack);

      // Neon accent bar under eaves for Bloom sparkle
      const neonColors = [PALETTE.neonCyan, PALETTE.neonPink, PALETTE.neonAmber];
      pushColoredBox(
        neonTrimGeos,
        frontFaceX + 0.26,
        baseY + 3.36,
        shop.z,
        0.09,
        0.08,
        shop.width - 1.5,
        neonColors[shop.signIndex % neonColors.length],
      );

      // Sidewalk Japanese vending machine
      if (shop.hasVending) {
        const vmZ = shop.z - shop.width * 0.37;
        const vmX = frontFaceX + 0.56;
        pushColoredBox(wallGeos, vmX, baseY + 0.95, vmZ, 0.72, 1.9, 1.15, '#e8f3ff');
        pushColoredBox(
          glowWinGeos,
          vmX + 0.37,
          baseY + 1.24,
          vmZ,
          0.05,
          0.95,
          0.96,
          '#9df7ff',
        );
        pushColoredBox(wallGeos, vmX + 0.37, baseY + 0.45, vmZ, 0.06, 0.42, 0.92, '#343b5c');
      }
    }

    unitBox.dispose();

    // Merge into just 4 draw calls total for the entire shopping district!
    const mergedWalls = mergeGeometries(wallGeos, false);
    const mergedGlow = mergeGeometries(glowWinGeos, false);
    const mergedSigns = mergeGeometries(signBoardGeos, false);
    const mergedNeon = mergeGeometries(neonTrimGeos, false);

    wallGeos.forEach((g) => g.dispose());
    glowWinGeos.forEach((g) => g.dispose());
    signBoardGeos.forEach((g) => g.dispose());
    neonTrimGeos.forEach((g) => g.dispose());

    const wallMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.06,
    });
    const wallMesh = new THREE.Mesh(mergedWalls, wallMat);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;

    const glowWinMat = new THREE.MeshStandardMaterial({
      map: shopWinTex,
      vertexColors: true,
      emissive: color('#ffcf86'),
      emissiveMap: shopWinTex,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const glowWinMesh = new THREE.Mesh(mergedGlow, glowWinMat);

    const signMat = new THREE.MeshStandardMaterial({
      map: this.signAtlas.diffuse,
      emissive: color('#ffffff'),
      emissiveMap: this.signAtlas.emissive,
      emissiveIntensity: 2.05,
      roughness: 0.32,
    });
    const signMesh = new THREE.Mesh(mergedSigns, signMat);

    const neonMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
    });
    // Boost neon vertex colors > 1.0 for crisp selective Bloom
    const neonColAttr = mergedNeon.attributes.color;
    for (let i = 0; i < neonColAttr.count; i++) {
      neonColAttr.setXYZ(
        i,
        neonColAttr.getX(i) * 1.95,
        neonColAttr.getY(i) * 1.95,
        neonColAttr.getZ(i) * 1.95,
      );
    }
    neonColAttr.needsUpdate = true;
    const neonMesh = new THREE.Mesh(mergedNeon, neonMat);

    this.group.add(wallMesh, glowWinMesh, signMesh, neonMesh);
    this.disposables.push(
      shopWinTex,
      mergedWalls,
      mergedGlow,
      mergedSigns,
      mergedNeon,
      wallMat,
      glowWinMat,
      signMat,
      neonMat,
      this.signAtlas,
    );

    scene.add(this.group);
  }

  dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
