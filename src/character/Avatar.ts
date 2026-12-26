import type * as THREE from 'three';

export type LocomotionState = 'idle' | 'walk' | 'run' | 'jump' | 'fly' | 'land';

export interface CharacterPose {
  state: LocomotionState;
  speedRatio: number; // 0..1
  walkPhase: number; // distance-driven radians
  verticalVelocity: number;
  jetThrust: number; // 0..1
  simTime: number;
  disableBlink?: boolean;
}

export interface Avatar {
  readonly name: string;
  readonly root: THREE.Group;
  readonly jetpackSocket: THREE.Object3D;
  readonly height: number;
  setOutlinesEnabled(enabled: boolean): void;
  update(dt: number, pose: CharacterPose): void;
  dispose(): void;
}
