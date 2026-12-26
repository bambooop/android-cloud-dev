import * as THREE from 'three';

export interface AABB2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

export class WorldCollision {
  readonly minX = -8.4;
  readonly maxX = 9.4;
  readonly minZ = -92;
  readonly maxZ = 92;
  readonly minY = 0;
  readonly maxY = 28;
  private readonly boxes: AABB2D[] = [];

  addBox(box: AABB2D): void {
    this.boxes.push(box);
  }

  getGroundHeight(x: number, _z: number): number {
    // Raised sidewalk on shop side (-X) and seaside promenade (+X), smooth curb
    if (x <= -4.4 || x >= 4.4) {
      return 0.14;
    }
    return 0;
  }

  resolvePosition(
    pos: THREE.Vector3,
    velocity: THREE.Vector3,
    radius = 0.34,
  ): boolean {
    let grounded = false;

    // World bounds (stay along coastal promenade when below seawall railing height)
    if (pos.x < this.minX + radius) {
      pos.x = this.minX + radius;
      if (velocity.x < 0) velocity.x = 0;
    }
    const maxAllowedX = pos.y > 1.35 ? 36 : this.maxX - radius;
    if (pos.x > maxAllowedX) {
      pos.x = maxAllowedX;
      if (velocity.x > 0) velocity.x = 0;
    }
    if (pos.z < this.minZ + radius) {
      pos.z = this.minZ + radius;
      if (velocity.z < 0) velocity.z = 0;
    }
    if (pos.z > this.maxZ - radius) {
      pos.z = this.maxZ - radius;
      if (velocity.z > 0) velocity.z = 0;
    }

    // Shopfront & prop AABBs
    for (const box of this.boxes) {
      if (pos.y >= box.maxY) continue;
      const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 1e-4) {
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          pos.x = box.maxX + radius;
        }
      }
    }

    // Ground & ocean water floor
    const groundY = pos.x > 10.2 ? -0.95 : this.getGroundHeight(pos.x, pos.z);
    if (pos.y <= groundY) {
      pos.y = groundY;
      if (velocity.y < 0) velocity.y = 0;
      grounded = pos.x <= 10.2;
    }

    if (pos.y > this.maxY) {
      pos.y = this.maxY;
      if (velocity.y > 0) velocity.y = 0;
    }

    return grounded;
  }
}
