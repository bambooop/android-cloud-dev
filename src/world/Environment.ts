import * as THREE from 'three';
import skyVert from '../shaders/sky.vert?raw';
import skyFrag from '../shaders/sky.frag?raw';
import { PALETTE, SUN_DIRECTION, color } from './Palette';
import type { QualityConfig } from '../core/Quality';

export class CoastalEnvironment {
  readonly skyMesh: THREE.Mesh;
  readonly sunLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly rimLight: THREE.DirectionalLight;
  readonly fog: THREE.Fog;

  private readonly skyMaterial: THREE.RawShaderMaterial;
  private readonly shadowExtent = 34;

  constructor(scene: THREE.Scene, quality: QualityConfig) {
    // Sunset gradient fog (warm peach-pink, never neutral grey)
    this.fog = new THREE.Fog(PALETTE.fog, quality.fogNear, quality.fogFar);
    scene.fog = this.fog;
    scene.background = color(PALETTE.skyHorizon);

    // Camera-centered golden-hour sky dome
    const skyGeo = new THREE.SphereGeometry(300, 32, 20);
    this.skyMaterial = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: SUN_DIRECTION.clone() },
        uZenithColor: { value: color(PALETTE.skyZenith) },
        uUpperColor: { value: color(PALETTE.skyUpper) },
        uMidColor: { value: color(PALETTE.skyMid) },
        uLowerColor: { value: color(PALETTE.skyLower) },
        uHorizonColor: { value: color(PALETTE.skyHorizon) },
        uSunColor: { value: color(PALETTE.sun) },
      },
    });
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMaterial);
    this.skyMesh.frustumCulled = false;
    this.skyMesh.renderOrder = -100;
    scene.add(this.skyMesh);

    // Primary golden sunset directional key light (casts shadows)
    this.sunLight = new THREE.DirectionalLight(PALETTE.sunLight, 2.25);
    this.sunLight.position.copy(SUN_DIRECTION).multiplyScalar(70);
    this.sunLight.castShadow = quality.shadowsEnabled;
    this.sunLight.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 165;
    this.sunLight.shadow.camera.left = -this.shadowExtent;
    this.sunLight.shadow.camera.right = this.shadowExtent;
    this.sunLight.shadow.camera.top = this.shadowExtent;
    this.sunLight.shadow.camera.bottom = -this.shadowExtent;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.035;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    // Chromatic sky/lavender-bounce hemisphere fill (keeps shadows luminous & anime-colorful)
    this.hemiLight = new THREE.HemisphereLight(
      PALETTE.hemiSky,
      PALETTE.hemiGround,
      1.15,
    );
    scene.add(this.hemiLight);

    // Soft cool-rose opposing rim fill so shopfronts & front portraits never lose detail
    this.rimLight = new THREE.DirectionalLight(PALETTE.fillLight, 0.65);
    this.rimLight.position.set(-28, 16, -34);
    scene.add(this.rimLight);
  }

  applyQuality(quality: QualityConfig): void {
    this.fog.near = quality.fogNear;
    this.fog.far = quality.fogFar;

    this.sunLight.castShadow = quality.shadowsEnabled;
    if (
      this.sunLight.shadow.mapSize.x !== quality.shadowMapSize ||
      this.sunLight.shadow.mapSize.y !== quality.shadowMapSize
    ) {
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
      this.sunLight.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    }
  }

  update(simTime: number, cameraPos: THREE.Vector3, focusPos: THREE.Vector3): void {
    this.skyMaterial.uniforms.uTime.value = simTime;
    this.skyMesh.position.copy(cameraPos);

    // Texel-snapped shadow follow around hero to prevent shadow shimmering
    const texelSize =
      (this.shadowExtent * 2) / Math.max(256, this.sunLight.shadow.mapSize.x);
    const snapX = Math.round(focusPos.x / texelSize) * texelSize;
    const snapZ = Math.round(focusPos.z / texelSize) * texelSize;

    this.sunLight.target.position.set(snapX, 0, snapZ);
    this.sunLight.position
      .copy(SUN_DIRECTION)
      .multiplyScalar(70)
      .add(this.sunLight.target.position);
  }

  dispose(): void {
    this.skyMesh.geometry.dispose();
    this.skyMaterial.dispose();
    this.sunLight.shadow.map?.dispose();
  }
}
