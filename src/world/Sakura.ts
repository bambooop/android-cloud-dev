import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import particlesVert from '../shaders/particles.vert?raw';
import particlesFrag from '../shaders/particles.frag?raw';
import { PALETTE, color } from './Palette';
import type { QualityConfig } from '../core/Quality';

interface TreePlacement {
  x: number;
  z: number;
  scale: number;
  rotY: number;
}

const TREE_PLACEMENTS: TreePlacement[] = [
  // Seaside promenade trees (staggered to frame the ocean sunset beautifully)
  { x: 6.2, z: -68, scale: 1.08, rotY: 0.4 },
  { x: 6.1, z: -46, scale: 0.96, rotY: 1.8 },
  { x: 6.3, z: -26, scale: 1.12, rotY: 3.1 },
  { x: 6.0, z: -10, scale: 1.02, rotY: 4.5 },
  { x: 6.2, z: 8, scale: 1.06, rotY: 0.9 },
  { x: 6.1, z: 26, scale: 0.98, rotY: 2.3 },
  { x: 6.3, z: 48, scale: 1.1, rotY: 5.1 },
  { x: 6.1, z: 70, scale: 1.0, rotY: 1.2 },
  // Shop-side sidewalk sakura accents
  { x: -5.8, z: -56, scale: 0.92, rotY: 2.2 },
  { x: -5.8, z: -32, scale: 1.04, rotY: 0.7 },
  { x: -5.8, z: -16, scale: 0.94, rotY: 3.9 },
  { x: -5.8, z: 4, scale: 0.98, rotY: 5.4 },
  { x: -5.8, z: 28, scale: 1.02, rotY: 1.5 },
  { x: -5.8, z: 52, scale: 0.95, rotY: 4.2 },
];

function createSakuraTrunkGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const mainTrunk = new THREE.CylinderGeometry(0.14, 0.24, 3.0, 7);
  mainTrunk.translate(0, 1.5, 0);
  parts.push(mainTrunk);

  const branchSpecs = [
    { rx: 0.48, ry: 0.3, rz: 0.42, y: 2.55, len: 1.85, rTop: 0.06, rBot: 0.11 },
    { rx: -0.42, ry: 2.1, rz: -0.45, y: 2.65, len: 1.75, rTop: 0.06, rBot: 0.11 },
    { rx: 0.32, ry: 4.1, rz: -0.5, y: 2.45, len: 1.65, rTop: 0.055, rBot: 0.1 },
  ];

  for (const b of branchSpecs) {
    const g = new THREE.CylinderGeometry(b.rTop, b.rBot, b.len, 6);
    g.translate(0, b.len * 0.5, 0);
    g.rotateX(b.rx);
    g.rotateZ(b.rz);
    g.rotateY(b.ry);
    g.translate(0, b.y, 0);
    parts.push(g);
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createBlossomClusterGeometry(): THREE.BufferGeometry {
  const puffs: THREE.BufferGeometry[] = [];
  const offsets: Array<[number, number, number, number]> = [
    [0, 0, 0, 0.92],
    [0.64, 0.14, 0.24, 0.68],
    [-0.6, 0.1, -0.22, 0.7],
    [0.16, 0.42, -0.44, 0.62],
    [-0.22, -0.1, 0.56, 0.6],
    [0.42, -0.14, -0.48, 0.56],
    [-0.46, 0.34, 0.32, 0.58],
  ];
  for (const [ox, oy, oz, r] of offsets) {
    const sph = new THREE.SphereGeometry(r, 10, 8);
    sph.scale(1.16, 0.78, 1.12);
    sph.translate(ox, oy, oz);
    puffs.push(sph);
  }
  const merged = mergeGeometries(puffs, false);
  puffs.forEach((p) => p.dispose());
  return merged;
}

interface PetalSeed {
  x0: number;
  y0: number;
  z0: number;
  speedY: number;
  driftX: number;
  driftZ: number;
  swayAmp: number;
  swayFreq: number;
  rotSpeed: number;
  phase: number;
  size: number;
  color: THREE.Color;
}

export class SakuraSystem {
  readonly group = new THREE.Group();
  private readonly trunksMesh: THREE.InstancedMesh;
  private readonly darkCanopyMesh: THREE.InstancedMesh;
  private readonly midCanopyMesh: THREE.InstancedMesh;
  private readonly lightCanopyMesh: THREE.InstancedMesh;

  private readonly maxPetals = 240;
  private activePetals = 240;
  private readonly petalMesh: THREE.InstancedMesh;
  private readonly petalPosScale: THREE.InstancedBufferAttribute;
  private readonly petalColorAlpha: THREE.InstancedBufferAttribute;
  private readonly petalRotPhase: THREE.InstancedBufferAttribute;
  private readonly petalSeeds: PetalSeed[] = [];

  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(scene: THREE.Scene, quality: QualityConfig) {
    this.group.name = 'SakuraSystem';

    const trunkGeo = createSakuraTrunkGeometry();
    const trunkMat = new THREE.MeshToonMaterial({
      color: '#5c3c4c',
    });

    const clusterGeo = createBlossomClusterGeometry();
    const darkMat = new THREE.MeshToonMaterial({
      color: PALETTE.sakuraDark,
    });
    const midMat = new THREE.MeshToonMaterial({
      color: PALETTE.sakuraMid,
      emissive: color('#61233a'),
      emissiveIntensity: 0.14,
    });
    const lightMat = new THREE.MeshToonMaterial({
      color: PALETTE.sakuraLight,
      emissive: color('#ffadc4'),
      emissiveIntensity: 0.22,
    });

    const treeCount = TREE_PLACEMENTS.length;
    this.trunksMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    this.darkCanopyMesh = new THREE.InstancedMesh(clusterGeo, darkMat, treeCount * 3);
    this.midCanopyMesh = new THREE.InstancedMesh(clusterGeo, midMat, treeCount * 4);
    this.lightCanopyMesh = new THREE.InstancedMesh(clusterGeo, lightMat, treeCount * 3);

    this.trunksMesh.castShadow = true;
    this.trunksMesh.receiveShadow = true;
    this.midCanopyMesh.castShadow = true;

    const dummy = new THREE.Object3D();
    let dIdx = 0;
    let mIdx = 0;
    let lIdx = 0;

    TREE_PLACEMENTS.forEach((t, i) => {
      dummy.position.set(t.x, 0.14, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      this.trunksMesh.setMatrixAt(i, dummy.matrix);

      const cos = Math.cos(t.rotY);
      const sin = Math.sin(t.rotY);
      const placeCluster = (
        mesh: THREE.InstancedMesh,
        index: number,
        lx: number,
        ly: number,
        lz: number,
        s: number,
      ) => {
        const wx = t.x + (lx * cos - lz * sin) * t.scale;
        const wz = t.z + (lx * sin + lz * cos) * t.scale;
        dummy.position.set(wx, 0.14 + ly * t.scale, wz);
        dummy.rotation.set(0, t.rotY + index * 0.7, 0);
        dummy.scale.setScalar(s * t.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      };

      // Lower shadow blossom layer
      placeCluster(this.darkCanopyMesh, dIdx++, -0.95, 3.3, 0.4, 1.05);
      placeCluster(this.darkCanopyMesh, dIdx++, 0.9, 3.25, -0.5, 1.0);
      placeCluster(this.darkCanopyMesh, dIdx++, 0.0, 3.15, 0.95, 0.95);

      // Main vibrant blossom crown
      placeCluster(this.midCanopyMesh, mIdx++, 0.0, 4.15, 0.0, 1.32);
      placeCluster(this.midCanopyMesh, mIdx++, -1.25, 3.85, -0.25, 1.08);
      placeCluster(this.midCanopyMesh, mIdx++, 1.2, 3.9, 0.35, 1.12);
      placeCluster(this.midCanopyMesh, mIdx++, 0.15, 3.8, -1.15, 1.02);

      // Sun-kissed pale blossom highlights on upper ocean-facing crown
      placeCluster(this.lightCanopyMesh, lIdx++, 0.45, 4.65, -0.25, 0.92);
      placeCluster(this.lightCanopyMesh, lIdx++, -0.45, 4.55, 0.35, 0.86);
      placeCluster(this.lightCanopyMesh, lIdx++, 1.05, 4.3, -0.55, 0.8);
    });

    this.trunksMesh.instanceMatrix.needsUpdate = true;
    this.darkCanopyMesh.instanceMatrix.needsUpdate = true;
    this.midCanopyMesh.instanceMatrix.needsUpdate = true;
    this.lightCanopyMesh.instanceMatrix.needsUpdate = true;

    this.group.add(
      this.trunksMesh,
      this.darkCanopyMesh,
      this.midCanopyMesh,
      this.lightCanopyMesh,
    );

    // Falling sakura petals instanced billboard batch (1 draw call)
    const quadGeo = new THREE.PlaneGeometry(1, 1);
    this.petalPosScale = new THREE.InstancedBufferAttribute(
      new Float32Array(this.maxPetals * 4),
      4,
    );
    this.petalColorAlpha = new THREE.InstancedBufferAttribute(
      new Float32Array(this.maxPetals * 4),
      4,
    );
    this.petalRotPhase = new THREE.InstancedBufferAttribute(
      new Float32Array(this.maxPetals * 2),
      2,
    );
    quadGeo.setAttribute('aInstPosScale', this.petalPosScale);
    quadGeo.setAttribute('aInstColorAlpha', this.petalColorAlpha);
    quadGeo.setAttribute('aInstRotPhase', this.petalRotPhase);

    const petalMat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: particlesVert,
      fragmentShader: particlesFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uShapeMode: { value: 0.0 },
      },
    });

    this.petalMesh = new THREE.InstancedMesh(quadGeo, petalMat, this.maxPetals);
    this.petalMesh.frustumCulled = false;
    this.group.add(this.petalMesh);

    // Deterministic seeded sakura petals around the coastal street
    let seed = 9001;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const tones = [
      color(PALETTE.sakuraLight),
      color(PALETTE.sakuraMid),
      color('#ffd2e3'),
    ];
    for (let i = 0; i < this.maxPetals; i++) {
      this.petalSeeds.push({
        x0: -7.5 + rand() * 17.5,
        y0: 0.4 + rand() * 8.5,
        z0: -72 + rand() * 144,
        speedY: 0.42 + rand() * 0.45,
        driftX: -0.35 - rand() * 0.35, // breeze blowing gently inland from sea
        driftZ: 0.18 + (rand() - 0.5) * 0.4,
        swayAmp: 0.45 + rand() * 0.65,
        swayFreq: 1.2 + rand() * 1.4,
        rotSpeed: (rand() - 0.5) * 3.0,
        phase: rand() * Math.PI * 2,
        size: 0.065 + rand() * 0.055,
        color: tones[i % tones.length],
      });
    }

    this.disposables.push(
      trunkGeo,
      clusterGeo,
      quadGeo,
      trunkMat,
      darkMat,
      midMat,
      lightMat,
      petalMat,
    );

    this.applyQuality(quality);
    this.update(0);
    scene.add(this.group);
  }

  applyQuality(quality: QualityConfig): void {
    const visibleTrees = Math.max(
      6,
      Math.round(TREE_PLACEMENTS.length * quality.sakuraDensity),
    );
    this.trunksMesh.count = visibleTrees;
    this.darkCanopyMesh.count = visibleTrees * 3;
    this.midCanopyMesh.count = visibleTrees * 4;
    this.lightCanopyMesh.count = visibleTrees * 3;

    this.activePetals = Math.min(this.maxPetals, quality.petalCount);
    this.petalMesh.count = this.activePetals;
  }

  update(simTime: number): void {
    const wrapH = 9.0;
    for (let i = 0; i < this.activePetals; i++) {
      const p = this.petalSeeds[i];
      const yRaw = p.y0 - simTime * p.speedY;
      const y = (((yRaw % wrapH) + wrapH) % wrapH) + 0.25;
      const x =
        p.x0 +
        ((simTime * p.driftX) % 18) +
        Math.sin(simTime * p.swayFreq + p.phase) * p.swayAmp;
      const z =
        p.z0 +
        ((simTime * p.driftZ) % 24) +
        Math.cos(simTime * (p.swayFreq * 0.8) + p.phase) * p.swayAmp * 0.6;

      // Fade cleanly near ground and top respawn height
      const fade =
        Math.min(1, (y - 0.25) / 0.8) * Math.min(1, (wrapH + 0.25 - y) / 1.0);

      this.petalPosScale.setXYZW(i, x, y, z, p.size);
      this.petalColorAlpha.setXYZW(i, p.color.r, p.color.g, p.color.b, 0.92 * fade);
      this.petalRotPhase.setXY(i, p.phase + simTime * p.rotSpeed, simTime * 2.2 + p.phase);
    }

    this.petalPosScale.needsUpdate = true;
    this.petalColorAlpha.needsUpdate = true;
    this.petalRotPhase.needsUpdate = true;
  }

  dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
