import * as THREE from 'three';

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0; // 0 looks along -Z (behind hero when hero faces -Z)
  pitch = 0.2; // radians above horizon
  distance = 3.55;

  private readonly minDistance = 2.0;
  private readonly maxDistance = 9.0;
  private readonly minPitch = -0.18;
  private readonly maxPitch = 1.05;

  private readonly currentPos = new THREE.Vector3(0, 1.9, 3.6);
  private readonly currentTarget = new THREE.Vector3(0, 1.15, 0);
  private readonly desiredPos = new THREE.Vector3();
  private readonly desiredTarget = new THREE.Vector3();
  private manualOverride = false;

  constructor(fov = 48, aspect = 16 / 9, near = 0.1, far = 360) {
    this.camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentTarget);
  }

  setAspect(width: number, height: number): void {
    this.camera.aspect = Math.max(0.2, width / Math.max(1, height));
    this.camera.updateProjectionMatrix();
  }

  setFar(far: number): void {
    this.camera.far = far;
    this.camera.updateProjectionMatrix();
  }

  setManualOverride(active: boolean): void {
    this.manualOverride = active;
  }

  setManualPose(
    pos: THREE.Vector3,
    target: THREE.Vector3,
    fov: number,
  ): void {
    this.manualOverride = true;
    this.camera.fov = fov;
    this.camera.position.copy(pos);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(true);
    this.currentPos.copy(pos);
    this.currentTarget.copy(target);
  }

  applyInput(lookDeltaX: number, lookDeltaY: number, zoomDelta: number): void {
    if (this.manualOverride) return;
    this.yaw -= lookDeltaX;
    this.pitch = Math.max(
      this.minPitch,
      Math.min(this.maxPitch, this.pitch + lookDeltaY),
    );
    this.distance = Math.max(
      this.minDistance,
      Math.min(this.maxDistance, this.distance + zoomDelta),
    );
  }

  resetBehind(facingYaw: number): void {
    this.manualOverride = false;
    this.yaw = facingYaw;
    this.pitch = 0.2;
    this.distance = 3.55;
  }

  snapToTarget(heroPos: THREE.Vector3, isFlying: boolean): void {
    this.computeDesired(heroPos, isFlying);
    this.currentPos.copy(this.desiredPos);
    this.currentTarget.copy(this.desiredTarget);
    this.camera.fov = 48;
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentTarget);
    this.camera.updateProjectionMatrix();
  }

  update(dt: number, heroPos: THREE.Vector3, isFlying: boolean): void {
    if (this.manualOverride) return;
    this.computeDesired(heroPos, isFlying);

    const smooth = 1 - Math.exp(-10 * dt);
    this.currentPos.lerp(this.desiredPos, smooth);
    this.currentTarget.lerp(this.desiredTarget, smooth);

    const targetFov = isFlying ? 56 : 48;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-6 * dt));
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentTarget);
  }

  private computeDesired(heroPos: THREE.Vector3, isFlying: boolean): void {
    const targetY = heroPos.y + (isFlying ? 1.25 : 1.15);
    this.desiredTarget.set(heroPos.x, targetY, heroPos.z);

    const dist = this.distance + (isFlying ? 0.9 : 0);
    const cosPitch = Math.cos(this.pitch);
    const offsetX = Math.sin(this.yaw) * cosPitch * dist;
    const offsetY = Math.sin(this.pitch) * dist + 0.35;
    const offsetZ = Math.cos(this.yaw) * cosPitch * dist;

    this.desiredPos.set(
      this.desiredTarget.x + offsetX,
      Math.max(0.45, this.desiredTarget.y + offsetY),
      this.desiredTarget.z + offsetZ,
    );

    // Simple wall clearance so camera doesn't clip into shop facades on -X
    if (this.desiredPos.x < -7.8) {
      this.desiredPos.x = -7.8;
    }
  }
}
