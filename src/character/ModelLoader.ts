import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm';
import type { Avatar, CharacterPose } from './Avatar';

function disposeObjectTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const val of Object.values(mat)) {
          if (val instanceof THREE.Texture) {
            val.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

class ExternalVRMAvatar implements Avatar {
  readonly name: string;
  readonly root: THREE.Group;
  readonly jetpackSocket: THREE.Object3D;
  readonly height: number;
  private readonly vrm: VRM | null;
  private readonly modelRoot: THREE.Object3D;

  constructor(name: string, gltf: GLTF) {
    this.name = name;
    this.root = new THREE.Group();
    this.root.name = `ExternalAvatar(${name})`;

    const vrm = (gltf.userData.vrm as VRM | undefined) ?? null;
    this.vrm = vrm;
    this.modelRoot = vrm ? vrm.scene : gltf.scene;

    if (vrm) {
      VRMUtils.removeUnnecessaryVertices(gltf.scene);
      VRMUtils.combineSkeletons(gltf.scene);
      VRMUtils.rotateVRM0(vrm);
    }

    // Normalize model height to ~1.65m and ground feet at y=0
    this.modelRoot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.modelRoot);
    const rawHeight = Math.max(0.1, box.max.y - box.min.y);
    const scale = 1.65 / rawHeight;
    this.modelRoot.scale.setScalar(scale);
    this.modelRoot.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(this.modelRoot);
    this.modelRoot.position.y -= scaledBox.min.y;
    this.height = 1.65;

    this.modelRoot.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.frustumCulled = false;
      }
    });

    this.root.add(this.modelRoot);

    this.jetpackSocket = new THREE.Object3D();
    this.jetpackSocket.name = 'JetpackSocket';
    const chestNode =
      vrm?.humanoid?.getNormalizedBoneNode('upperChest') ??
      vrm?.humanoid?.getNormalizedBoneNode('chest') ??
      null;

    if (chestNode) {
      this.jetpackSocket.position.set(0, 0.04, 0.14);
      chestNode.add(this.jetpackSocket);
    } else {
      this.jetpackSocket.position.set(0, 1.16, 0.15);
      this.root.add(this.jetpackSocket);
    }
  }

  setOutlinesEnabled(_enabled: boolean): void {
    // External VRM/GLB controls its own MToon outlines
  }

  update(dt: number, pose: CharacterPose): void {
    if (!this.vrm) {
      const bob =
        pose.state === 'walk' || pose.state === 'run'
          ? Math.abs(Math.sin(pose.walkPhase)) * 0.045
          : Math.sin(pose.simTime * 2.2) * 0.008;
      this.modelRoot.position.y = bob;
      this.modelRoot.rotation.x =
        pose.state === 'fly' ? 0.34 : pose.state === 'run' ? 0.12 : 0;
      return;
    }

    const h = this.vrm.humanoid;
    if (h) {
      const spine = h.getNormalizedBoneNode('spine');
      const lUpperArm = h.getNormalizedBoneNode('leftUpperArm');
      const rUpperArm = h.getNormalizedBoneNode('rightUpperArm');
      const lUpperLeg = h.getNormalizedBoneNode('leftUpperLeg');
      const rUpperLeg = h.getNormalizedBoneNode('rightUpperLeg');
      const lLowerLeg = h.getNormalizedBoneNode('leftLowerLeg');
      const rLowerLeg = h.getNormalizedBoneNode('rightLowerLeg');

      const swing =
        pose.state === 'walk' || pose.state === 'run'
          ? Math.sin(pose.walkPhase) * (pose.state === 'run' ? 0.65 : 0.35)
          : 0;

      if (spine) {
        spine.rotation.x =
          pose.state === 'fly'
            ? 0.32
            : pose.state === 'run'
              ? 0.14
              : Math.sin(pose.simTime * 2.4) * 0.018;
      }
      if (lUpperArm) {
        lUpperArm.rotation.z = pose.state === 'fly' ? 0.8 : 1.15;
        lUpperArm.rotation.x = pose.state === 'fly' ? -0.35 : -swing * 0.75;
      }
      if (rUpperArm) {
        rUpperArm.rotation.z = pose.state === 'fly' ? -0.8 : -1.15;
        rUpperArm.rotation.x = pose.state === 'fly' ? -0.35 : swing * 0.75;
      }
      if (lUpperLeg && rUpperLeg && lLowerLeg && rLowerLeg) {
        if (pose.state === 'fly') {
          lUpperLeg.rotation.x = -0.25;
          rUpperLeg.rotation.x = -0.45;
          lLowerLeg.rotation.x = 0.35;
          rLowerLeg.rotation.x = 0.62;
        } else if (pose.state === 'jump') {
          lUpperLeg.rotation.x = 0.38;
          rUpperLeg.rotation.x = -0.2;
          lLowerLeg.rotation.x = 0.55;
          rLowerLeg.rotation.x = 0.35;
        } else {
          lUpperLeg.rotation.x = swing;
          rUpperLeg.rotation.x = -swing;
          lLowerLeg.rotation.x = Math.max(0, -swing * 0.85);
          rLowerLeg.rotation.x = Math.max(0, swing * 0.85);
        }
      }
    }

    // Gentle blink on VRM expressions
    if (this.vrm.expressionManager && !pose.disableBlink) {
      const cycle = pose.simTime % 4.3;
      const blink = cycle > 4.16 ? Math.sin(((cycle - 4.16) / 0.14) * Math.PI) : 0;
      this.vrm.expressionManager.setValue('blink', blink);
    }

    this.vrm.update(dt);
  }

  dispose(): void {
    disposeObjectTree(this.root);
  }
}

export class ModelLoader {
  private readonly loader: GLTFLoader;

  constructor() {
    this.loader = new GLTFLoader();
    this.loader.register((parser) => new VRMLoaderPlugin(parser));
  }

  async loadBundledHeroIfPresent(): Promise<Avatar | null> {
    // Build-time constant prevents any 404 console error when public/models/hero.vrm does not exist.
    if (!__HAS_HERO_VRM__) {
      return null;
    }
    const url = `${import.meta.env.BASE_URL}models/hero.vrm`;
    const gltf = await this.loader.loadAsync(url);
    return new ExternalVRMAvatar('hero.vrm', gltf);
  }

  async loadFromFile(file: File): Promise<Avatar> {
    const buffer = await file.arrayBuffer();
    const gltf = await this.loader.parseAsync(buffer, '');
    return new ExternalVRMAvatar(file.name, gltf);
  }
}
