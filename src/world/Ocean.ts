import * as THREE from 'three';
import oceanVert from '../shaders/ocean.vert?raw';
import oceanFrag from '../shaders/ocean.frag?raw';
import { PALETTE, SUN_DIRECTION, color } from './Palette';
import type { QualityConfig } from '../core/Quality';

export const SEAWALL_X = 10.5;

export class CoastalOcean {
  readonly mesh: THREE.Mesh;
  private readonly material: THREE.RawShaderMaterial;

  constructor(scene: THREE.Scene, quality: QualityConfig) {
    const width = 580;
    const length = 720;
    const geo = new THREE.PlaneGeometry(width, length, 148, 148);
    geo.rotateX(-Math.PI / 2);

    this.material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: oceanVert,
      fragmentShader: oceanFrag,
      uniforms: {
        uTime: { value: 0 },
        uCameraPos: { value: new THREE.Vector3() },
        uSunDir: { value: SUN_DIRECTION.clone() },
        uSunColor: { value: color(PALETTE.sun) },
        uDeepColor: { value: color(PALETTE.oceanDeep) },
        uMidColor: { value: color(PALETTE.oceanMid) },
        uShallowColor: { value: color(PALETTE.oceanShallow) },
        uFoamColor: { value: color(PALETTE.oceanFoam) },
        uSkyHorizonColor: { value: color(PALETTE.skyHorizon) },
        uSkyZenithColor: { value: color(PALETTE.skyZenith) },
        uFogColor: { value: color(PALETTE.fog) },
        uFogNear: { value: quality.fogNear },
        uFogFar: { value: quality.fogFar },
        uSeawallX: { value: SEAWALL_X },
      },
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.position.set(SEAWALL_X + width * 0.5 - 0.8, -1.15, 0);
    this.mesh.receiveShadow = false;
    scene.add(this.mesh);
  }

  applyQuality(quality: QualityConfig): void {
    this.material.uniforms.uFogNear.value = quality.fogNear;
    this.material.uniforms.uFogFar.value = quality.fogFar;
  }

  update(simTime: number, cameraPos: THREE.Vector3): void {
    this.material.uniforms.uTime.value = simTime;
    (this.material.uniforms.uCameraPos.value as THREE.Vector3).copy(cameraPos);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
