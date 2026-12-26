import * as THREE from 'three';
import type { InputSnapshot } from '../input/Input';
import type { WorldCollision } from '../world/Collision';
import type { Avatar, CharacterPose, LocomotionState } from './Avatar';
import { JetpackController } from './Jetpack';
import { ModelLoader } from './ModelLoader';
import { createPlaceholderAvatar } from './Placeholder';

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    4,
    size * 0.5,
    size * 0.5,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(34, 20, 56, 0.55)');
  grad.addColorStop(0.55, 'rgba(42, 24, 66, 0.25)');
  grad.addColorStop(1, 'rgba(42, 24, 66, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class CharacterController {
  readonly root = new THREE.Group();
  readonly position = new THREE.Vector3(0, 0, 0);
  readonly velocity = new THREE.Vector3(0, 0, 0);
  readonly jetpack: JetpackController;
  readonly modelLoader: ModelLoader;

  facingYaw = 0; // 0 faces -Z
  state: LocomotionState = 'idle';
  jetThrust = 0;

  private avatar: Avatar;
  private grounded = true;
  private airTime = 0;
  private landTimer = 0;
  private walkPhase = 0;
  private speedRatio = 0;
  private outlinesEnabled = true;
  private readonly contactShadow: THREE.Mesh;
  private readonly shadowTex: THREE.CanvasTexture;

  private readonly forwardVec = new THREE.Vector3();
  private readonly rightVec = new THREE.Vector3();
  private readonly moveDir = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    this.root.name = 'CharacterController';
    scene.add(this.root);

    this.modelLoader = new ModelLoader();
    this.jetpack = new JetpackController();
    scene.add(this.jetpack.particleMesh);

    // Subtle colored contact shadow decal beneath hero's feet
    this.shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.02;
    scene.add(this.contactShadow);

    // Start immediately with the polished procedural anime protagonist
    this.avatar = createPlaceholderAvatar();
    this.mountAvatar(this.avatar);
  }

  async initBundledAvatar(): Promise<string> {
    try {
      const external = await this.modelLoader.loadBundledHeroIfPresent();
      if (external) {
        this.swapAvatar(external);
        return `已加载默认 VRM：${external.name}`;
      }
    } catch {
      // Fallback safely to placeholder avatar
    }
    return '当前：二次元占位主角（支持热载 .vrm/.glb）';
  }

  async loadExternalFile(file: File): Promise<void> {
    const nextAvatar = await this.modelLoader.loadFromFile(file);
    this.swapAvatar(nextAvatar);
  }

  private mountAvatar(avatar: Avatar): void {
    avatar.setOutlinesEnabled(this.outlinesEnabled);
    this.root.add(avatar.root);
    this.jetpack.attachTo(avatar.jetpackSocket);
  }

  private swapAvatar(nextAvatar: Avatar): void {
    const prev = this.avatar;
    this.jetpack.packGroup.removeFromParent();
    this.avatar = nextAvatar;
    this.mountAvatar(nextAvatar);
    prev.dispose();
  }

  setOutlinesEnabled(enabled: boolean): void {
    this.outlinesEnabled = enabled;
    this.avatar.setOutlinesEnabled(enabled);
  }

  getAvatarName(): string {
    return this.avatar.name;
  }

  resetForVerify(
    pos: THREE.Vector3,
    facingYaw: number,
    state: LocomotionState,
    thrust: number,
    simTime: number,
    disableBlink: boolean,
  ): void {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.facingYaw = facingYaw;
    this.state = state;
    this.jetThrust = thrust;
    this.grounded = state !== 'fly' && state !== 'jump';
    this.airTime = this.grounded ? 0 : 1.0;
    this.landTimer = 0;
    this.walkPhase = 0;
    this.speedRatio = state === 'run' || state === 'fly' ? 1 : 0;

    this.root.position.copy(this.position);
    this.root.rotation.set(0, this.facingYaw, 0);
    this.root.updateMatrixWorld(true);

    const pose: CharacterPose = {
      state,
      speedRatio: this.speedRatio,
      walkPhase: this.walkPhase,
      verticalVelocity: state === 'fly' ? 1.2 : 0,
      jetThrust: thrust,
      simTime,
      disableBlink,
    };

    // Pass dt = 0 so Placeholder snaps immediately to the requested pose without lag
    this.avatar.update(0, pose);
    this.root.updateMatrixWorld(true);

    if (state === 'fly' && thrust > 0.5) {
      this.jetpack.prepopulateFlightTrail(this.position);
    } else {
      this.jetpack.resetDeterministic();
    }
    this.updateContactShadow(0);
  }

  update(
    dt: number,
    simTime: number,
    input: InputSnapshot,
    cameraYaw: number,
    collision: WorldCollision,
  ): void {
    // Camera-relative planar basis (yaw=0 -> forward is -Z, right is +X)
    this.forwardVec.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    this.rightVec.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));

    this.moveDir
      .set(0, 0, 0)
      .addScaledVector(this.rightVec, input.moveX)
      .addScaledVector(this.forwardVec, input.moveY);

    const inputMag = Math.min(1, this.moveDir.length());
    if (inputMag > 0.01) {
      this.moveDir.divideScalar(this.moveDir.length());
    }

    // Jump initiation
    if (input.jumpPressed && this.grounded) {
      this.velocity.y = 6.2;
      this.grounded = false;
      this.airTime = 0;
      this.landTimer = 0;
    }

    // Jetpack triggers on dedicated Jetpack button OR holding Space while airborne
    const wantsJet =
      input.jetpackHeld || (!this.grounded && input.jumpHeld && this.airTime > 0.16);

    const targetThrust = wantsJet ? 1.0 : 0.0;
    this.jetThrust += (targetThrust - this.jetThrust) * (1 - Math.exp(-14 * dt));

    // Horizontal locomotion
    const maxSpeed = wantsJet ? 8.2 : input.sprint ? 6.0 : 2.8;
    const accel = this.grounded ? 16 : 9;
    const targetVx = this.moveDir.x * maxSpeed * inputMag;
    const targetVz = this.moveDir.z * maxSpeed * inputMag;
    const hBlend = 1 - Math.exp(-accel * dt);
    this.velocity.x += (targetVx - this.velocity.x) * hBlend;
    this.velocity.z += (targetVz - this.velocity.z) * hBlend;

    // Vertical physics (gravity vs jetpack thrust)
    if (wantsJet) {
      this.grounded = false;
      const targetVy = 4.6;
      this.velocity.y += (targetVy - this.velocity.y) * (1 - Math.exp(-6.5 * dt));
    } else {
      this.velocity.y -= 16.5 * dt;
    }

    this.position.addScaledVector(this.velocity, dt);
    const wasGrounded = this.grounded;
    this.grounded = collision.resolvePosition(this.position, this.velocity);

    if (!wasGrounded && this.grounded) {
      this.landTimer = 0.12;
      this.airTime = 0;
    } else if (!this.grounded) {
      this.airTime += dt;
    } else if (this.landTimer > 0) {
      this.landTimer = Math.max(0, this.landTimer - dt);
    }

    // Smooth character facing toward movement direction
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (inputMag > 0.08 && horizSpeed > 0.15) {
      const targetYaw = Math.atan2(-this.moveDir.x, -this.moveDir.z);
      let diff = targetYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * (1 - Math.exp(-12 * dt));
    }

    // Determine locomotion state
    if (wantsJet || (!this.grounded && this.jetThrust > 0.25)) {
      this.state = 'fly';
    } else if (!this.grounded) {
      this.state = 'jump';
    } else if (this.landTimer > 0 && horizSpeed < 1.2) {
      this.state = 'land';
    } else if (horizSpeed > 3.6) {
      this.state = 'run';
    } else if (horizSpeed > 0.2) {
      this.state = 'walk';
    } else {
      this.state = 'idle';
    }

    this.speedRatio = THREE.MathUtils.clamp(horizSpeed / 6.0, 0, 1);
    if (this.grounded && horizSpeed > 0.15) {
      // Distance-driven gait cycle reduces foot sliding
      this.walkPhase += (horizSpeed * dt) / 0.34;
    }

    this.root.position.copy(this.position);
    this.root.rotation.set(0, this.facingYaw, 0);

    const pose: CharacterPose = {
      state: this.state,
      speedRatio: this.speedRatio,
      walkPhase: this.walkPhase,
      verticalVelocity: this.velocity.y,
      jetThrust: this.jetThrust,
      simTime,
    };

    this.avatar.update(dt, pose);
    this.jetpack.update(dt, this.jetThrust, simTime);
    this.updateContactShadow(collision.getGroundHeight(this.position.x, this.position.z));
  }

  private updateContactShadow(groundY: number): void {
    const heightAboveGround = Math.max(0, this.position.y - groundY);
    const fade = Math.max(0, 1 - heightAboveGround / 6.5);
    this.contactShadow.visible = fade > 0.03 && this.position.x <= 10.2;
    this.contactShadow.position.set(this.position.x, groundY + 0.025, this.position.z);
    const scale = 1 + heightAboveGround * 0.16;
    this.contactShadow.scale.set(scale, 1, scale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.68 * fade;
  }

  dispose(): void {
    this.jetpack.dispose();
    this.avatar.dispose();
    this.contactShadow.geometry.dispose();
    (this.contactShadow.material as THREE.Material).dispose();
    this.shadowTex.dispose();
    this.contactShadow.removeFromParent();
    this.root.removeFromParent();
  }
}
