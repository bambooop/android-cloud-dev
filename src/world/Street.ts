import * as THREE from 'three';
import { PALETTE, color } from './Palette';
import { SEAWALL_X } from './Ocean';

function createRoadTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Blue-violet sunlit anime asphalt
  ctx.fillStyle = PALETTE.asphalt;
  ctx.fillRect(0, 0, w, h);

  // Subtle asphalt grain
  for (let i = 0; i < 4500; i++) {
    const x = (i * 197) % w;
    const y = (i * 541) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,235,0.04)' : 'rgba(22,18,38,0.06)';
    ctx.fillRect(x, y, 2, 3);
  }

  // Edge solid white lines
  ctx.fillStyle = 'rgba(255, 245, 238, 0.88)';
  ctx.fillRect(22, 0, 12, h);
  ctx.fillRect(w - 34, 0, 12, h);

  // Center warm amber-white dashed lane divider
  ctx.fillStyle = 'rgba(255, 218, 152, 0.92)';
  for (let y = 24; y < h; y += 128) {
    ctx.fillRect(w * 0.5 - 7, y, 14, 72);
  }

  // Pedestrian crosswalk band once per tile
  ctx.fillStyle = 'rgba(255, 246, 242, 0.82)';
  for (let x = 58; x < w - 58; x += 48) {
    ctx.fillRect(x, 420, 26, 130);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createSidewalkTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = PALETTE.sidewalk;
  ctx.fillRect(0, 0, size, size);

  // Warm anime promenade paving grid
  const step = 64;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      ctx.fillStyle =
        (gx + gy) % 2 === 0
          ? 'rgba(255, 242, 234, 0.24)'
          : 'rgba(176, 132, 144, 0.14)';
      ctx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
    }
  }
  ctx.strokeStyle = 'rgba(130, 96, 118, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 84);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export class CoastalStreet {
  readonly group = new THREE.Group();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(scene: THREE.Scene) {
    this.group.name = 'CoastalStreet';
    const length = 210;

    const roadTex = createRoadTexture();
    const walkTex = createSidewalkTexture();
    this.disposables.push(roadTex, walkTex);

    // 1. Two-lane coastal asphalt road (x: -4.4 .. +4.4)
    const roadGeo = new THREE.PlaneGeometry(8.8, length);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    this.group.add(roadMesh);
    this.disposables.push(roadGeo, roadMat);

    // 2. Shop sidewalk (-X) & Seaside Promenade (+X)
    const walkMat = new THREE.MeshStandardMaterial({
      map: walkTex,
      roughness: 0.82,
      metalness: 0.04,
    });
    this.disposables.push(walkMat);

    const westWalkGeo = new THREE.BoxGeometry(6.6, 0.28, length);
    const westWalk = new THREE.Mesh(westWalkGeo, walkMat);
    westWalk.position.set(-7.7, 0.0, 0);
    westWalk.receiveShadow = true;
    this.group.add(westWalk);
    this.disposables.push(westWalkGeo);

    const eastWalkGeo = new THREE.BoxGeometry(6.1, 0.28, length);
    const eastWalk = new THREE.Mesh(eastWalkGeo, walkMat);
    eastWalk.position.set(7.45, 0.0, 0);
    eastWalk.receiveShadow = true;
    this.group.add(eastWalk);
    this.disposables.push(eastWalkGeo);

    // 3. Concrete seawall embankment dropping into the ocean
    const seawallGeo = new THREE.BoxGeometry(1.1, 3.0, length + 10);
    const seawallMat = new THREE.MeshStandardMaterial({
      color: PALETTE.seawall,
      roughness: 0.88,
      metalness: 0.05,
    });
    const seawall = new THREE.Mesh(seawallGeo, seawallMat);
    seawall.position.set(SEAWALL_X, -1.28, 0);
    seawall.receiveShadow = true;
    this.group.add(seawall);
    this.disposables.push(seawallGeo, seawallMat);

    // 4. Seaside guardrail (continuous top & mid bars + instanced vertical posts)
    const railMetalMat = new THREE.MeshStandardMaterial({
      color: '#f2e8ef',
      roughness: 0.42,
      metalness: 0.35,
    });
    this.disposables.push(railMetalMat);

    const topBarGeo = new THREE.BoxGeometry(0.08, 0.07, length - 4);
    const topBar = new THREE.Mesh(topBarGeo, railMetalMat);
    topBar.position.set(10.15, 1.12, 0);
    topBar.castShadow = true;
    this.group.add(topBar);

    const midBar = new THREE.Mesh(topBarGeo, railMetalMat);
    midBar.position.set(10.15, 0.68, 0);
    this.group.add(midBar);
    this.disposables.push(topBarGeo);

    const postCount = 66;
    const postGeo = new THREE.CylinderGeometry(0.035, 0.042, 1.04, 8);
    const posts = new THREE.InstancedMesh(postGeo, railMetalMat, postCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < postCount; i++) {
      const z = -98 + (i / (postCount - 1)) * 196;
      dummy.position.set(10.15, 0.64, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      posts.setMatrixAt(i, dummy.matrix);
    }
    posts.instanceMatrix.needsUpdate = true;
    posts.castShadow = true;
    this.group.add(posts);
    this.disposables.push(postGeo);

    // 5. Instanced retro coastal street lamps (poles + HDR glowing globes)
    this.buildStreetLamps();

    // 6. Instanced seaside benches facing the sunset ocean
    this.buildBenches();

    // 7. Anime coastal utility poles along the shop curb
    this.buildUtilityPoles();

    scene.add(this.group);
  }

  private buildStreetLamps(): void {
    const positions: Array<[number, number, number]> = [];
    for (let z = -88; z <= 88; z += 16) {
      positions.push([9.2, 0.14, z]);
      positions.push([-4.95, 0.14, z + 8]);
    }
    const count = positions.length;

    const poleGeo = new THREE.CylinderGeometry(0.055, 0.09, 4.4, 8);
    const poleMat = new THREE.MeshStandardMaterial({
      color: '#3c3658',
      roughness: 0.45,
      metalness: 0.45,
    });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, count);

    const armGeo = new THREE.BoxGeometry(0.72, 0.07, 0.07);
    const arms = new THREE.InstancedMesh(armGeo, poleMat, count);

    const globeGeo = new THREE.SphereGeometry(0.22, 12, 10);
    const globeMat = new THREE.MeshStandardMaterial({
      color: '#fff5d6',
      emissive: color('#ffb85c'),
      emissiveIntensity: 2.3,
      roughness: 0.2,
    });
    const globes = new THREE.InstancedMesh(globeGeo, globeMat, count);

    const dummy = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      const inward = x > 0 ? -1 : 1;

      dummy.position.set(x, y + 2.2, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + inward * 0.34, y + 4.28, z);
      dummy.updateMatrix();
      arms.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x + inward * 0.64, y + 4.12, z);
      dummy.updateMatrix();
      globes.setMatrixAt(i, dummy.matrix);
    });

    poles.instanceMatrix.needsUpdate = true;
    arms.instanceMatrix.needsUpdate = true;
    globes.instanceMatrix.needsUpdate = true;
    poles.castShadow = true;

    this.group.add(poles, arms, globes);
    this.disposables.push(poleGeo, armGeo, globeGeo, poleMat, globeMat);
  }

  private buildBenches(): void {
    const zList = [-66, -42, -18, 6, 30, 54, 78];
    const count = zList.length;

    const woodMat = new THREE.MeshStandardMaterial({
      color: '#c97e62',
      roughness: 0.72,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#3d375c',
      roughness: 0.45,
      metalness: 0.4,
    });

    const seatGeo = new THREE.BoxGeometry(0.54, 0.08, 1.85);
    const backGeo = new THREE.BoxGeometry(0.08, 0.44, 1.85);
    const legGeo = new THREE.BoxGeometry(0.46, 0.42, 0.1);

    const seats = new THREE.InstancedMesh(seatGeo, woodMat, count);
    const backs = new THREE.InstancedMesh(backGeo, woodMat, count);
    const legs = new THREE.InstancedMesh(legGeo, frameMat, count * 2);

    const dummy = new THREE.Object3D();
    zList.forEach((z, i) => {
      const bx = 7.7;
      const by = 0.14;

      dummy.position.set(bx, by + 0.44, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      seats.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx - 0.24, by + 0.68, z);
      dummy.rotation.set(0, 0, 0.16);
      dummy.updateMatrix();
      backs.setMatrixAt(i, dummy.matrix);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(bx, by + 0.21, z - 0.72);
      dummy.updateMatrix();
      legs.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(bx, by + 0.21, z + 0.72);
      dummy.updateMatrix();
      legs.setMatrixAt(i * 2 + 1, dummy.matrix);
    });

    seats.instanceMatrix.needsUpdate = true;
    backs.instanceMatrix.needsUpdate = true;
    legs.instanceMatrix.needsUpdate = true;
    seats.castShadow = true;

    this.group.add(seats, backs, legs);
    this.disposables.push(seatGeo, backGeo, legGeo, woodMat, frameMat);
  }

  private buildUtilityPoles(): void {
    const zList = [-76, -46, -16, 14, 44, 74];
    const count = zList.length;

    const concreteMat = new THREE.MeshStandardMaterial({
      color: '#b8a9b8',
      roughness: 0.86,
    });
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 8.6, 8);
    const crossGeo = new THREE.BoxGeometry(1.5, 0.1, 0.12);

    const poles = new THREE.InstancedMesh(poleGeo, concreteMat, count);
    const crossarms = new THREE.InstancedMesh(crossGeo, concreteMat, count);

    const dummy = new THREE.Object3D();
    zList.forEach((z, i) => {
      dummy.position.set(-5.35, 4.44, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(-5.35, 8.0, z);
      dummy.updateMatrix();
      crossarms.setMatrixAt(i, dummy.matrix);
    });

    poles.instanceMatrix.needsUpdate = true;
    crossarms.instanceMatrix.needsUpdate = true;
    poles.castShadow = true;

    this.group.add(poles, crossarms);
    this.disposables.push(poleGeo, crossGeo, concreteMat);
  }

  dispose(): void {
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
