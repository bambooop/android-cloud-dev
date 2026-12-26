import * as THREE from 'three';
import { color } from '../world/Palette';
import { batch, loft, tint, type ToonMaterials } from './Toon';

type Ring = [height: number, width: number, depth: number, z?: number, x?: number];

// All tailoring profiles use millimetres relative to the joint that wears them.
function shape(rows: Ring[], paint: THREE.Color, sides = 20, power = 1) {
  const round = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), power);
  return tint(loft(rows.length, sides, (r, a) => {
    const [y, w, d, z = 0, x = 0] = rows[r];
    return [(x + w * round(Math.sin(a))) / 1000, y / 1000, (z - d * round(Math.cos(a))) / 1000];
  }), paint);
}

export function createTorso(m: ToonMaterials) {
  const coat = shape([
    [-157, 0, 0], [-157, 143, 99], [-137, 145, 101], [-110, 131, 94],
    [-68, 123, 86], [-23, 125, 90], [35, 138, 100, -3], [103, 154, 113, -9],
    [145, 157, 113, -9], [190, 163, 101, -5], [233, 186, 91],
    [256, 175, 82], [276, 122, 66], [288, 63, 53], [288, 0, 0],
  ], m.jacket.color, 32);
  const waistband = shape([[-157, 144, 100], [-152, 146, 102], [-126, 142, 101], [-123, 140, 100]], m.collar.color);
  const piping = shape([[-140, 147, 103], [-135, 146, 103]], m.whiteTrim.color);
  const neck = shape([[266, 62, 54], [302, 47, 45], [354, 44, 44], [395, 56, 52]], m.skin.color);
  return batch([coat, waistband, piping, neck], m.clothBatch, 'Cropped jacket');
}

export function createSailorJacket(m: ToonMaterials) {
  const navy = m.collar.color, white = m.whiteTrim.color, coral = m.ribbon.color;
  const pieces = [
    shape([[103, 137, 4, 109], [108, 144, 7, 109], [220, 147, 9, 100],
      [265, 133, 14, 78], [281, 107, 17, 57], [291, 65, 15, 36]], navy, 32, 0.23),
    shape([[30, 3, 3, -106], [115, 3, 3, -123]], navy),
  ];
  for (const inset of [10, 21]) {
    const y = 103 + inset;
    pieces.push(shape([[y, 143 - inset, 2, 116 - inset * 0.06],
      [y + 4, 143 - inset, 2, 116 - inset * 0.06]], white, 16, 0.2));
  }
  for (const s of [-1, 1]) {
    const lapel: Ring[] = [
      [141, 9, 6, -127, 6], [185, 26, 9, -112, 32], [232, 40, 14, -84, 73],
      [263, 43, 15, -62, 91], [284, 40, 18, -35, 83], [295, 38, 30, 0, 77],
      [302, 20, 12, 0, 72], [303, 0, 0, 0, 72],
    ];
    pieces.push(shape(lapel.map(([y, w, d, z, x]) => [y, w, d, z, s * x!]), navy, 24, 0.56));
    for (const k of [0.44, 0.71]) {
      pieces.push(shape(lapel.slice(0, 5).map(([y, w, d, z, x]) =>
        [y, 2.2, 2, z! - d * (k > 0.6 ? 0.92 : 1), s * (x! + k * w)]), white, 8));
      const x = (k > 0.6 ? 133 : 122) * s;
      pieces.push(shape([[k > 0.6 ? 113 : 124, 2, 2, 115, x], [218, 2, 2, 109, x],
        [265, 2, 2, 91, x * 0.88]], white, 8));
    }
    // Pinched loops, darker folds, and two free ends over the front of the V.
    pieces.push(shape([[0, 11, 8], [28, 24, 15], [56, 35, 18], [69, 32, 13], [74, 0, 0]], coral)
      .rotateZ(-s * 1.32).translate(s * 0.006, 0.145, -0.143));
    pieces.push(shape([[0, 2, 2], [28, 7, 3], [52, 0, 0]], color('#c52e5a'))
      .rotateZ(-s * 1.32).translate(s * 0.007, 0.145, -0.158));
    pieces.push(shape([[42, 21, 4, -118, s * 38], [65, 22, 5, -132, s * 33],
      [108, 15, 6, -141, s * 23], [148, 10, 5, -142, s * 7]], coral, 12, 0.55));
  }
  pieces.push(shape([[130, 0, 0, -151], [132, 15, 10, -151], [148, 17, 15, -151],
    [162, 14, 12, -151], [164, 0, 0, -151]], coral));
  pieces.push(tint(new THREE.SphereGeometry(0.009, 12, 8).translate(0, 0.148, -0.163), color('#ffce79')));
  return batch(pieces, m.clothBatch, 'Sailor collar and bow');
}

export function createPleatedSkirt(m: ToonMaterials) {
  const folds = [1, 1.012, 0.917, 0.927];
  const shades = [1, 1, 0.53, 0.68];
  const rows = [0, 4, 16, 16.3, 24, 24.3, 115, 192, 235, 250];
  const panels = loft(rows.length, 22 * folds.length, (r, a, i) => {
    const t = rows[r] / 250;
    const angle = a + t * 0.115;
    const radius = (275 - 141 * t ** 1.24) * (1 + (folds[i % 4] - 1) * (1 - t));
    return [radius * Math.sin(angle) / 1000, (rows[r] - 250) / 1000,
      -radius * 0.88 * Math.cos(angle) / 1000];
  });
  const skirt = tint(panels, i => {
    const r = Math.floor(i / 88);
    const fabric = r === 3 || r === 4 ? m.whiteTrim : m.skirt;
    return fabric.color.clone().multiplyScalar(shades[i % 4]);
  });
  const hem = shape([[-250, 0, 0], [-250, 253, 222], [-244, 253, 222]], m.skirt.color, 44);
  const mesh = batch([skirt, hem], m.clothBatch, 'Knife pleats');
  mesh.position.y = 0.07;
  return mesh;
}

export function createArm(m: ToonMaterials, side: number) {
  const shoulder = new THREE.Group(), elbow = new THREE.Group();
  shoulder.position.set(0.152 * side, 0.218, 0.004);
  const restAngle = 0.19 * side;
  shoulder.rotation.z = restAngle;
  elbow.position.y = -0.245;
  elbow.rotation.z = -side * 0.05;
  const sleeve = shape([
    [-276, 0, 0], [-268, 26, 28], [-244, 42, 43], [-205, 45, 46], [-112, 47, 48],
    [-55, 49, 50], [-14, 48, 49], [10, 41, 43], [24, 27, 29], [31, 0, 0],
  ], m.jacket.color, 24);
  const forearm = [
    shape([[-212, 34, 36], [-186, 46, 47], [-158, 48, 49], [-85, 44, 45],
      [-12, 42, 43], [14, 37, 38], [30, 0, 0]], m.jacket.color, 24),
    shape([[-230, 0, 0], [-230, 32, 33], [-224, 38, 39], [-188, 41, 42], [-182, 39, 40]], m.collar.color, 20),
    shape([[-216, 40, 41], [-211, 41, 42]], m.whiteTrim.color, 20),
    shape([[-342, 0, 0, -6], [-334, 11, 18, -6], [-304, 17, 28], [-276, 20, 32],
      [-252, 19, 25], [-216, 21, 22]], m.skin.color, 20),
    shape([[-302, 0, 0, -30], [-290, 9, 9, -31], [-262, 9, 11, -20]], m.skin.color, 14)
      .translate(-side * 0.01, 0, 0),
  ];
  shoulder.add(batch([sleeve], m.clothBatch, 'Sleeve'), elbow);
  elbow.add(batch(forearm, m.clothBatch, 'Cuff and hand'));
  return { shoulder, elbow, side, restAngle };
}

export function createBoot(m: ToonMaterials) {
  const sole = color('#19172f');
  return batch([
    shape([[-96, 0, 0, -111], [-96, 56, 67, -111], [-85, 59, 74, -111],
      [-73, 59, 74, -111]], sole, 24, 0.7),
    shape([[-96, 0, 0, 26], [-96, 43, 37, 26], [-75, 47, 40, 26]], sole, 20, 0.55),
    shape([[-81, 53, 119, -57], [-71, 59, 126, -58], [-47, 58, 124, -57],
      [-32, 56, 112, -47], [-19, 52, 84, -21], [7, 49, 62, -3],
      [46, 54, 57], [68, 54, 56], [69, 0, 0]], m.boots.color, 24, 0.76),
    shape([[-76, 58, 125, -58], [-68, 60, 128, -58]], m.whiteTrim.color, 24, 0.75),
    shape([[31, 54, 58], [39, 56, 60], [68, 57, 59], [73, 51, 55]], m.collar.color),
    shape([[54, 58, 61], [61, 58, 61]], m.ribbon.color),
  ], m.clothBatch, 'Deck boot');
}

export function createLeg(m: ToonMaterials, side: number) {
  const hip = new THREE.Group(), knee = new THREE.Group(), ankle = new THREE.Group();
  hip.position.x = side * 0.078;
  knee.position.y = -0.378;
  ankle.position.y = -0.366;
  const thigh = shape([[-421, 0, 0], [-408, 33, 33], [-381, 48, 49], [-341, 50, 50],
    [-280, 56, 58], [-180, 67, 73], [-80, 76, 82], [-14, 74, 76], [32, 59, 63], [58, 0, 0]], m.skin.color);
  const sock = shape([[-422, 0, 0], [-409, 35, 36], [-384, 50, 51],
    [-344, 52, 53], [-268, 60, 62], [-254, 61, 64]], m.socks.color);
  const band = shape([[-276, 61, 63], [-269, 62, 64]], m.whiteTrim.color);
  const calf = shape([[-363, 34, 36], [-310, 35, 36], [-235, 38, 41, 5], [-157, 47, 52, 9],
    [-110, 50, 54, 8], [-64, 48, 49, 3], [-18, 47, 49], [7, 47, 48],
    [33, 33, 33], [43, 0, 0]], m.socks.color);
  hip.add(batch([thigh, sock, band], m.clothBatch, 'Thigh and stocking'), knee);
  knee.add(batch([calf], m.clothBatch, 'Calf'), ankle);
  ankle.add(createBoot(m));
  return { hip, knee, ankle, side };
}
