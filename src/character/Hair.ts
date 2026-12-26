import * as THREE from 'three';
import type { CharacterPose } from './Avatar';
import { addOutline, batch, loft, tint, type ToonMaterials } from './Toon';

type Point = [number, number, number];

export function createAnimeHair(materials: ToonMaterials, outlineMat: THREE.Material, outlineList: THREE.Mesh[]) {
  const group = new THREE.Group();
  group.name = 'Hair';
  const base = materials.hair.color, rawGlint = materials.hairHighlight.color;
  const glint = base.clone().lerp(rawGlint, 0.58);
  const shade = base.clone().multiplyScalar(0.76);
  const mid = base.clone().lerp(rawGlint, 0.22);
  const crown = loft(20, 48, (r, a) => {
    const c = Math.cos(a);
    const edge = -0.117 + 0.172 * THREE.MathUtils.smoothstep(c, -0.35, 0.85);
    const lowerY = THREE.MathUtils.lerp(edge, 0.06, r / 6);
    const angle = r < 6 ? Math.asin(Math.max(0, lowerY - 0.02) / 0.114)
      : THREE.MathUtils.lerp(Math.asin(0.04 / 0.114), Math.PI / 2, (r - 6) / 13);
    const y = r < 6 ? lowerY : 0.02 + 0.114 * Math.sin(angle);
    const radius = Math.cos(angle) * (1 - 0.09 * Math.max(0, -y) / 0.12 + 0.008 * Math.cos(16 * a));
    return [0.114 * radius * Math.sin(a), y, 0.006 - 0.123 * radius * c];
  });
  const bob = [tint(crown, i => {
    const row = Math.floor(i / 48);
    if (row < 5) return shade;
    if (row === 11 || row === 12) return mid;
    return base;
  })];

  // Millimetre control points, root to tip. The flattened cross section follows the bend.
  function lock(points: Point[], width: number, depth: number, shine: number, sides = 14) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const sections = 18;
    const strand = loft(sections + 1, sides, (r, a) => {
      const t = 1 - r / sections;
      const p = path.getPoint(t);
      const axis = path.getTangent(t);
      const normal = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(1, 0, 0)).normalize();
      const across = new THREE.Vector3().crossVectors(normal, axis);
      const taper = Math.pow(Math.sin(Math.PI * Math.pow(t, 1.32)), 0.7);
      p.addScaledVector(across, Math.sin(a) * width * taper);
      p.addScaledVector(normal, -Math.cos(a) * depth * taper);
      return [p.x / 1000, p.y / 1000, p.z / 1000];
    });
    return tint(strand, i => {
      const row = Math.floor(i / sides);
      const col = i % sides;
      const frontFacing = col === 0 || col === 1 || col === sides - 1;
      if ((row === shine || row === shine + 1) && frontFacing) return glint;
      if (row === shine - 1 || row === shine + 2) return mid;
      if (row < 3) return shade;
      return base;
    });
  }

  const fringe: THREE.BufferGeometry[] = [];
  // Offset part, alternating pointed tips and staggered lavender reflection bands.
  const bangs: [number, number, number, number][] = [
    [-94, -86, -60, 19], [-78, -67, -19, 21], [-57, -39, 16, 22],
    [-32, -15, 8, 22], [-6, 11, 2, 19], [19, 38, 13, 20],
    [44, 62, 2, 21], [69, 77, -31, 20], [89, 93, -69, 17],
  ];
  for (const [i, [x, tip, y, width]] of bangs.entries()) {
    const z = -119 + 0.0049 * x * x;
    fringe.push(lock([
      [-19 + x * 0.32, 119, -29], [x * 0.72 - 7, 88, z * 0.81],
      [x, 48, z], [tip, y, z + 10],
    ], width, 10, 7 + i % 3));
  }
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.30, x = Math.sin(a), z = Math.cos(a);
    bob.push(lock([
      [x * 69, 96, 78 * z], [x * 109, 21, 122 * z + 4],
      [x * 110, -73, 114 * z + 10], [x * 94 + 8, -150 + 15 * Math.sin(i * 4), 84 * z + 24],
    ], 28, 16, 10 + (i % 2)));
  }
  const tails: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    fringe.push(lock([
      [76 * s, 72, -43], [95 * s, -12, -69], [87 * s, -104, -66],
      [97 * s, -178, -73], [73 * s, -238, -112],
    ], 17, 12, 11));
    fringe.push(lock([[94 * s, 49, -28], [109 * s, -52, -41], [113 * s, -142, -33]], 10, 10, 9));
    const tail = new THREE.Group();
    tail.position.set(s * 0.108, -0.048, 0.063);
    const pieces = [
      lock([[0, 0, 0], [35 * s, -20, 15], [62 * s, -98, 52], [83 * s, -190, 40], [110 * s, -222, 28]], 39, 31, 9),
      lock([[0, 0, 0], [23 * s, -68, 26], [37 * s, -135, 61], [66 * s, -248, 63]], 28, 27, 10),
      lock([[0, 0, 0], [58 * s, -45, 20], [98 * s, -138, 28], [126 * s, -155, 44]], 20, 18, 10),
      tint(new THREE.TorusGeometry(0.026, 0.009, 8, 20).rotateY(s * 1.07).rotateZ(-s * 0.62)
        .translate(s * 0.013, -0.009, 0.007), materials.ribbon.color),
      tint(new THREE.SphereGeometry(0.013, 12, 8).translate(s * 0.021, 0.006, -0.016), materials.whiteTrim.color),
    ];
    const mesh = batch(pieces, materials.hairBatch, 'Low ponytail');
    addOutline(mesh, outlineMat, outlineList);
    tail.add(mesh);
    tails.push(tail);
    group.add(tail);
  }
  fringe.push(lock([[0, 119, 2], [19, 157, 4], [48, 165, -4], [63, 144, -12]], 6, 4, 9));
  const cap = batch(bob, materials.hairBatch, 'Layered bob');
  addOutline(cap, outlineMat, outlineList);
  group.add(cap, batch(fringe, materials.hairBatch, 'Fringe and sidelocks'));

  return {
    group,
    update(dt: number, pose: CharacterPose) {
      const flying = pose.state === 'fly';
      const stride = pose.state === 'run' || pose.state === 'walk' ? pose.speedRatio : 0;
      const blend = dt > 0 ? 1 - Math.exp(-12 * dt) : 1;
      tails.forEach((tail, i) => {
        const wave = Math.sin(pose.simTime * 3.2 + i * 1.4);
        const swing = stride * Math.sin(pose.walkPhase - 0.7 + i * Math.PI);
        const pitch = flying ? -1.04 + wave * 0.09 : -0.05 - 0.32 * stride + 0.16 * swing + wave * 0.035;
        tail.rotation.x += (pitch - tail.rotation.x) * blend;
        tail.rotation.z = (i * 2 - 1) * (0.06 + wave * 0.045 + 0.11 * swing);
      });
    },
    dispose() {
      group.removeFromParent();
      group.traverse(node => {
        if (node instanceof THREE.Mesh && node.material === materials.hairBatch) node.geometry.dispose();
      });
    },
  };
}
