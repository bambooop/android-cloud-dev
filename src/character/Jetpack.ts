import * as THREE from 'three';
import { PALETTE, color } from '../world/Palette';
import particlesVert from '../shaders/particles.vert?raw';
import particlesFrag from '../shaders/particles.frag?raw';
import { batch, loft, tint } from './Toon';

const COUNT = 64;
const CYAN = color(PALETTE.jetpackGlow);
const AMBER = color('#FFAD45');
const SPACING = 0.103;
const TILT = -0.54;

function buildPack(group: THREE.Group, core: THREE.MeshStandardMaterial) {
  const navy = color(PALETTE.jetpack), ceramic = color(PALETTE.jetpackTrim);
  const steel = color('#262943');
  const body: THREE.BufferGeometry[] = [], lights: THREE.BufferGeometry[] = [];
  function shell(x: number, z: number, profile: [number, number, number][], paint: THREE.Color) {
    return tint(loft(profile.length, 24, (r, a) => {
      const [height, radius, depth] = profile[r];
      return [x + radius * Math.sin(a), height, z - depth * Math.cos(a)];
    }), paint);
  }
  body.push(shell(0, 0.036, [
    [-0.125, 0, 0], [-0.097, 0.063, 0.035], [-0.044, 0.129, 0.047],
    [0.063, 0.12, 0.045], [0.093, 0.045, 0.033], [0.097, 0, 0],
  ], navy));
  body.push(shell(0, 0.086, [
    [-0.12, 0, 0], [-0.076, 0.035, 0.031], [0.045, 0.052, 0.041], [0.091, 0, 0],
  ], steel));
  for (const s of [-1, 1]) {
    const x = s * SPACING;
    body.push(shell(x, 0.073, [
      [-0.096, 0, 0], [-0.087, 0.049, 0.052], [-0.058, 0.057, 0.058],
      [0.039, 0.062, 0.066], [0.093, 0.053, 0.057], [0.124, 0.03, 0.036], [0.135, 0, 0],
    ], ceramic));
    body.push(shell(x, 0.075, [
      [-0.101, 0, 0], [-0.096, 0.05, 0.054], [-0.062, 0.059, 0.061],
      [-0.05, 0.059, 0.061], [-0.049, 0, 0],
    ], navy));
    body.push(shell(x, 0.133, [[-0.064, 0, 0], [-0.033, 0.022, 0.012],
      [0.058, 0.02, 0.015], [0.092, 0, 0]], steel));
    lights.push(shell(x, 0.145, [[-0.038, 0, 0], [-0.029, 0.008, 0.004],
      [0.053, 0.008, 0.005], [0.069, 0, 0]], CYAN));
    lights.push(shell(s * 0.014, 0.124, [[-0.069, 0, 0], [-0.012, 0.006, 0.006],
      [0.048, 0.006, 0.007], [0.064, 0, 0]], CYAN));

    // Model the nozzle from its exit plane, sharing that transform with the flame bases.
    const atExit = (g: THREE.BufferGeometry) => g.rotateX(TILT).translate(x, -0.136, 0.129);
    body.push(tint(atExit(new THREE.CylinderGeometry(0.038, 0.053, 0.075, 24)
      .translate(0, 0.0375, 0)), steel));
    body.push(tint(atExit(new THREE.TorusGeometry(0.049, 0.005, 8, 24)
      .rotateX(Math.PI / 2).translate(0, 0.014, 0)), AMBER.clone().multiplyScalar(2.8)));
    lights.push(tint(atExit(new THREE.TorusGeometry(0.036, 0.007, 8, 24)
      .rotateX(Math.PI / 2)), CYAN));
  }
  const frame = batch(body, new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: 0.32, roughness: 0.39,
  }), 'Ceramic thrusters');
  const strips = batch(lights, core, 'Power rails');
  strips.castShadow = false;
  group.add(frame, strips);

  const exhaust = new THREE.Group();
  exhaust.position.set(0, -0.136, 0.129);
  exhaust.rotation.x = TILT;
  group.add(exhaust);
  const flames = batch([-1, 1].map(s => tint(new THREE.ConeGeometry(0.035, 1, 20)
    .rotateX(Math.PI).translate(s * SPACING, -0.5, 0),
    i => i < 21 ? AMBER : CYAN)), new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }), 'Flames');
  flames.castShadow = flames.visible = false;
  exhaust.add(flames);
  return { exhaust, flames };
}

function attribute(size: number) {
  return new THREE.InstancedBufferAttribute(new Float32Array(COUNT * size), size)
    .setUsage(THREE.DynamicDrawUsage);
}

export class JetpackController {
  readonly packGroup = new THREE.Group();
  readonly particleMesh: THREE.InstancedMesh;
  private readonly core = new THREE.MeshStandardMaterial({
    color: '#092735', emissive: CYAN, emissiveIntensity: 0.9,
  });
  private readonly pack = buildPack(this.packGroup, this.core);
  private readonly positions = attribute(4);
  private readonly colors = attribute(4);
  private readonly phases = attribute(2);
  private readonly particles = Array.from({ length: COUNT }, () => ({
    position: new THREE.Vector3(), velocity: new THREE.Vector3(),
    age: 0, life: 0, size: 0, angle: 0, energy: 0,
  }));
  private readonly origins = [new THREE.Vector3(), new THREE.Vector3()];
  private readonly direction = new THREE.Vector3();
  private cursor = 0;
  private emission = 0;
  private seed = 12345;

  constructor() {
    this.packGroup.name = 'Jetpack';
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.setAttribute('aInstPosScale', this.positions);
    geometry.setAttribute('aInstColorAlpha', this.colors);
    geometry.setAttribute('aInstRotPhase', this.phases);
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: particlesVert, fragmentShader: particlesFrag,
      uniforms: { uShapeMode: { value: 1.0 } },
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.particleMesh = new THREE.InstancedMesh(geometry, material, COUNT);
    this.particleMesh.name = 'World exhaust';
    this.particleMesh.frustumCulled = false;
    this.particleMesh.visible = false;
  }

  attachTo(socket: THREE.Object3D) {
    socket.add(this.packGroup);
    this.resetParticles();
  }

  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  private sampleNozzles(worldOrigin?: THREE.Vector3) {
    const { exhaust } = this.pack;
    exhaust.updateWorldMatrix(true, false);
    const matrix = exhaust.matrixWorld;
    this.direction.set(0, -1, 0).transformDirection(matrix);
    this.origins.forEach((origin, i) => origin.set((2 * i - 1) * SPACING, 0, 0).applyMatrix4(matrix));
    if (worldOrigin) {
      // Rebase the trail to the requested avatar origin, preserving the animated socket offset.
      let root: THREE.Object3D = this.packGroup;
      while (root.parent && !(root.parent instanceof THREE.Scene)) root = root.parent;
      const shift = worldOrigin.clone().sub(root.getWorldPosition(new THREE.Vector3()));
      for (const origin of this.origins) origin.add(shift);
    }
  }

  private spawn(thrust: number, elapsed: number, prefill = false) {
    const index = this.cursor;
    this.cursor = (index + 1) % COUNT;
    const p = this.particles[index];
    p.life = 0.42 + 0.16 * this.random();
    p.age = prefill ? p.life * elapsed : elapsed;
    p.size = 0.12 + 0.13 * this.random();
    p.angle = this.random() * 2 * Math.PI;
    p.energy = thrust;
    p.velocity.copy(this.direction).multiplyScalar(1.8 + 2.7 * thrust + this.random());
    p.velocity.x += 0.55 * (this.random() - 0.5);
    p.velocity.y += 0.46 * (this.random() - 0.5);
    p.velocity.z += 0.55 * (this.random() - 0.5);
    p.position.copy(this.origins[index % 2]).addScaledVector(p.velocity, p.age);
  }

  private upload() {
    let visible = false;
    for (const [i, p] of this.particles.entries()) {
      if (p.age >= p.life) {
        this.colors.setW(i, 0);
        continue;
      }
      visible = true;
      const t = p.age / p.life, fade = 1 - t;
      const heat = THREE.MathUtils.smoothstep(t, 0.09, 0.68);
      const { x, y, z } = p.position;
      this.positions.setXYZW(i, x, y, z, p.size * (1.2 - t * 0.55));
      this.colors.setXYZW(i, 0.34 + 2.5 * heat, 2.2 - 1.92 * heat, 3.1 - 3.04 * heat,
        p.energy * fade * 0.74);
      this.phases.setXY(i, 0.23 * Math.sin(p.angle + 4 * t), p.angle + 8 * t);
    }
    this.particleMesh.visible = visible;
    this.positions.needsUpdate = this.colors.needsUpdate = this.phases.needsUpdate = true;
  }

  update(dt: number, thrust: number, simTime: number) {
    thrust = THREE.MathUtils.clamp(thrust, 0, 1);
    this.core.emissiveIntensity = THREE.MathUtils.lerp(0.9, 4.2, thrust);
    const { flames } = this.pack;
    flames.visible = thrust > 0.05;
    flames.scale.y = (0.13 + 0.32 * thrust) * (1 + 0.08 * Math.sin(47 * simTime) + 0.05 * Math.cos(73 * simTime));
    if (!flames.visible && !this.particleMesh.visible) return;
    for (const p of this.particles) {
      if (p.age >= p.life) continue;
      p.age += dt;
      p.position.addScaledVector(p.velocity, dt);
    }
    if (flames.visible) {
      this.sampleNozzles();
      const rate = 125 * thrust;
      this.emission = Math.min(COUNT, this.emission + dt * rate);
      while (this.emission >= 1) {
        this.emission--;
        this.spawn(thrust, this.emission / rate);
      }
    }
    this.upload();
  }

  resetParticles() {
    this.cursor = this.emission = 0;
    for (const p of this.particles) p.life = p.age = 0;
    for (const a of [this.positions, this.colors, this.phases]) {
      a.array.fill(0);
      a.needsUpdate = true;
    }
    this.particleMesh.visible = false;
  }

  resetDeterministic() {
    this.seed = 12345;
    this.resetParticles();
    this.update(0, 0, 0);
  }

  prepopulateFlightTrail(worldOrigin?: THREE.Vector3) {
    this.resetDeterministic();
    this.update(0, 1, 0);
    this.sampleNozzles(worldOrigin);
    for (let i = 0; i < COUNT; i++) this.spawn(1, (i + 0.5) / COUNT, true);
    this.upload();
  }

  dispose() {
    this.packGroup.removeFromParent();
    this.particleMesh.removeFromParent();
    this.packGroup.traverse(node => {
      if (node instanceof THREE.Mesh) {
        node.geometry.dispose();
        node.material.dispose();
      }
    });
    this.particleMesh.geometry.dispose();
    const material = this.particleMesh.material;
    if (!Array.isArray(material)) material.dispose();
    this.particleMesh.dispose();
  }
}
