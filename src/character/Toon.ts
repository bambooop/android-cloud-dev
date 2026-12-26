import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE, color } from '../world/Palette';
import outlineVert from '../shaders/outline.vert?raw';
import outlineFrag from '../shaders/outline.frag?raw';

export function createToonGradient(steps: number[]): THREE.DataTexture {
  const texture = new THREE.DataTexture(new Uint8Array(steps), steps.length, 1, THREE.RedFormat);
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.NoColorSpace;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

export function createToonMaterials() {
  const skinRamp = createToonGradient([160, 195, 232, 255]);
  const hairRamp = createToonGradient([70, 128, 204, 255]);
  const clothRamp = createToonGradient([92, 148, 214, 255]);
  const toon = (hex: string, gradientMap = clothRamp, vertexColors = false) =>
    new THREE.MeshToonMaterial({ color: color(hex), gradientMap, vertexColors });
  const materials = {
    skin: toon(PALETTE.skin, skinRamp),
    hair: toon(PALETTE.hair, hairRamp),
    hairHighlight: toon(PALETTE.hairHighlight, hairRamp),
    jacket: toon(PALETTE.outfitLight),
    collar: toon(PALETTE.outfit),
    ribbon: toon(PALETTE.outfitAccent),
    skirt: toon(PALETTE.outfit),
    socks: toon('#302940'),
    boots: toon('#272441'),
    whiteTrim: toon('#fffaff'),
    hairBatch: toon('#ffffff', hairRamp, true),
    clothBatch: toon('#ffffff', clothRamp, true),
  };
  return {
    ...materials, skinRamp,
    dispose() {
      for (const material of Object.values(materials)) material.dispose();
      for (const texture of [skinRamp, hairRamp, clothRamp]) texture.dispose();
    },
  };
}

export type ToonMaterials = ReturnType<typeof createToonMaterials>;

export function createOutlineMaterial(thickness: number, fogNear = 48, fogFar = 225): THREE.RawShaderMaterial {
  return new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.BackSide,
    vertexShader: outlineVert, fragmentShader: outlineFrag,
    uniforms: {
      uThickness: { value: thickness }, uMaxDistance: { value: 8 },
      uOutlineColor: { value: color(PALETTE.outline) },
      uFogColor: { value: color(PALETTE.fog) },
      uFogNear: { value: fogNear }, uFogFar: { value: fogFar },
    },
  });
}

export function addOutline(mesh: THREE.Mesh, outlineMat: THREE.Material, outlineList: THREE.Mesh[]): THREE.Mesh {
  const child = new THREE.Mesh(mesh.geometry, outlineMat);
  child.name = `${mesh.name} outline`;
  mesh.add(child);
  outlineList.push(child);
  return child;
}

// Closed rings run from bottom to top; angle zero is the front (-Z).
export function loft(rows: number, sides: number,
  point: (row: number, angle: number, index: number) => [number, number, number],
): THREE.BufferGeometry {
  const positions: number[] = [], indices: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < sides; i++) {
      positions.push(...point(r, i * Math.PI * 2 / sides, i));
      if (r === 0) continue;
      const a = (r - 1) * sides + i, b = (r - 1) * sides + (i + 1) % sides;
      indices.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Bake each rigid part's palette into vertices, so stripes and seams cost no extra draws.
export function tint(geometry: THREE.BufferGeometry, shade: THREE.Color | ((i: number) => THREE.Color)) {
  const rgb = new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3);
  for (let i = 0; i < rgb.count; i++) {
    const c = typeof shade === 'function' ? shade(i) : shade;
    rgb.setXYZ(i, c.r, c.g, c.b);
  }
  geometry.setAttribute('color', rgb);
  geometry.deleteAttribute('uv');
  return geometry;
}

export function batch(parts: THREE.BufferGeometry[], material: THREE.Material, name: string) {
  const mesh = new THREE.Mesh(mergeGeometries(parts), material);
  mesh.name = name;
  mesh.castShadow = true;
  for (const part of parts) part.dispose();
  return mesh;
}
