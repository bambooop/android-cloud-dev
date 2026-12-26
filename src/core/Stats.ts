import type * as THREE from 'three';

export interface FrameStats {
  fps: number;
  calls: number;
  triangles: number;
  frameCount: number;
}

export class StatsTracker {
  private framesInWindow = 0;
  private elapsedInWindow = 0;
  private fps = 60;
  private calls = 0;
  private triangles = 0;
  private totalFrames = 0;

  beginFrame(renderer: THREE.WebGLRenderer): void {
    renderer.info.reset();
  }

  endFrame(renderer: THREE.WebGLRenderer, dtSeconds: number): void {
    this.calls = renderer.info.render.calls;
    this.triangles = renderer.info.render.triangles;
    this.totalFrames += 1;

    if (dtSeconds > 0 && dtSeconds < 1) {
      this.framesInWindow += 1;
      this.elapsedInWindow += dtSeconds;
      if (this.elapsedInWindow >= 0.35) {
        this.fps = Math.round(this.framesInWindow / this.elapsedInWindow);
        this.framesInWindow = 0;
        this.elapsedInWindow = 0;
      }
    }
  }

  snapshot(): FrameStats {
    return {
      fps: this.fps,
      calls: this.calls,
      triangles: this.triangles,
      frameCount: this.totalFrames,
    };
  }
}
