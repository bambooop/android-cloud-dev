import type * as THREE from 'three';
import type { QualityConfig } from '../core/Quality';
import { WorldCollision } from './Collision';
import { CoastalEnvironment } from './Environment';
import { CoastalOcean } from './Ocean';
import { SakuraSystem } from './Sakura';
import { CoastalShops } from './Shops';
import { DistantSkyline } from './Skyline';
import { CoastalStreet } from './Street';

export class CoastalWorld {
  readonly collision: WorldCollision;
  readonly environment: CoastalEnvironment;
  readonly ocean: CoastalOcean;
  readonly street: CoastalStreet;
  readonly shops: CoastalShops;
  readonly skyline: DistantSkyline;
  readonly sakura: SakuraSystem;

  constructor(scene: THREE.Scene, quality: QualityConfig) {
    this.collision = new WorldCollision();
    this.environment = new CoastalEnvironment(scene, quality);
    this.ocean = new CoastalOcean(scene, quality);
    this.street = new CoastalStreet(scene);
    this.shops = new CoastalShops(scene, this.collision);
    this.skyline = new DistantSkyline(scene);
    this.sakura = new SakuraSystem(scene, quality);
  }

  applyQuality(quality: QualityConfig): void {
    this.environment.applyQuality(quality);
    this.ocean.applyQuality(quality);
    this.sakura.applyQuality(quality);
  }

  update(
    simTime: number,
    cameraPos: THREE.Vector3,
    focusPos: THREE.Vector3,
  ): void {
    this.environment.update(simTime, cameraPos, focusPos);
    this.ocean.update(simTime, cameraPos);
    this.sakura.update(simTime);
  }

  dispose(): void {
    this.environment.dispose();
    this.ocean.dispose();
    this.street.dispose();
    this.shops.dispose();
    this.skyline.dispose();
    this.sakura.dispose();
  }
}
