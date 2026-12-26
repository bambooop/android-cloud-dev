import * as THREE from 'three';
import { PALETTE, color } from './Palette';

function createTowerWindowTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  // Warm illuminated sunset/dusk high-rise office windows
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let row = 8; row < h - 12; row += 14) {
    for (let col = 8; col < w - 8; col += 16) {
      const r = nextRand();
      if (r > 0.56) {
        ctx.fillStyle = r > 0.85 ? '#ffdf9e' : '#ff9f82';
        ctx.fillRect(col, row, 9, 6);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export class DistantSkyline {
  readonly group = new THREE.Group();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(scene: THREE.Scene) {
    this.group.name = 'DistantSkyline';

    const winTex = createTowerWindowTexture();
    this.disposables.push(winTex);

    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: color('#ffb380'),
      emissiveMap: winTex,
      emissiveIntensity: 0.72,
      roughness: 0.9,
      metalness: 0.05,
    });

    const specs: Array<{
      x: number;
      z: number;
      w: number;
      h: number;
      d: number;
      tint: string;
    }> = [];

    // Backdrop city towers behind the inland shop row (-X)
    let seed = 4242;
    const rand = () => {
      seed = (seed * 48271) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 32; i++) {
      const z = -155 + i * 9.5 + (rand() - 0.5) * 3.5;
      const tier = i % 2;
      const x = tier === 0 ? -34 - rand() * 18 : -58 - rand() * 28;
      const h = tier === 0 ? 16 + rand() * 28 : 26 + rand() * 38;
      const w = 7 + rand() * 8.5;
      const d = 7 + rand() * 8.5;
      specs.push({
        x,
        z,
        w,
        h,
        d,
        tint: tier === 0 ? PALETTE.skyline : PALETTE.skylineFar,
      });
    }

    // Far inland-to-headland coastal silhouettes (stays low on the ocean side to leave sunset & sea open!)
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const x = -65 + t * 72; // stops around x = +7 so +X sunset ocean is wide open!
      const z = -195 - rand() * 28;
      const h = (1 - t * 0.55) * (16 + rand() * 22);
      specs.push({
        x,
        z,
        w: 8 + rand() * 9,
        h,
        d: 8 + rand() * 9,
        tint: PALETTE.skylineFar,
      });
    }

    const towers = new THREE.InstancedMesh(towerGeo, towerMat, specs.length);
    const dummy = new THREE.Object3D();
    const tintColor = new THREE.Color();

    specs.forEach((s, i) => {
      dummy.position.set(s.x, s.h * 0.5 - 1.5, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s.w, s.h, s.d);
      dummy.updateMatrix();
      towers.setMatrixAt(i, dummy.matrix);
      tintColor.set(s.tint);
      towers.setColorAt(i, tintColor);
    });

    towers.instanceMatrix.needsUpdate = true;
    if (towers.instanceColor) towers.instanceColor.needsUpdate = true;

    // Iconic seaside sunset spire tower on the far headland (-Z / slight +X)
    const spireGeo = new THREE.ConeGeometry(2.1, 46, 6);
    const spireMat = new THREE.MeshStandardMaterial({
      color: PALETTE.skyline,
      emissive: color('#ff9878'),
      emissiveIntensity: 0.28,
      roughness: 0.7,
    });
    const spire = new THREE.Mesh(spireGeo, spireMat);
    spire.position.set(16, 21, -210);

    const beaconGeo = new THREE.SphereGeometry(0.95, 8, 8);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: color(PALETTE.neonPink).multiplyScalar(2.6),
      toneMapped: false,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(16, 45.2, -210);

    // Distant inland coastal headland ground connecting far road end into the bay skyline
    const headlandGeo = new THREE.BoxGeometry(115, 3.0, 420);
    const headlandMat = new THREE.MeshStandardMaterial({
      color: '#9c839f',
      roughness: 0.92,
    });
    const headland = new THREE.Mesh(headlandGeo, headlandMat);
    headland.position.set(-47.5, -1.65, -70);

    this.group.add(towers, spire, beacon, headland);
    this.disposables.push(
      towerGeo,
      towerMat,
      spireGeo,
      spireMat,
      beaconGeo,
      beaconMat,
      headlandGeo,
      headlandMat,
    );
    scene.add(this.group);
  }

  dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
