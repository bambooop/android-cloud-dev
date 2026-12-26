export class FixedLoop {
  readonly fixedStep = 1 / 60;
  private rafId: number | null = null;
  private running = false;
  private paused = false;
  private lastTimeMs = 0;
  private accumulator = 0;
  private simTime = 0;

  private readonly onFixedUpdate: (dt: number, simTime: number) => void;
  private readonly onRender: (frameDt: number, simTime: number) => void;

  constructor(
    onFixedUpdate: (dt: number, simTime: number) => void,
    onRender: (frameDt: number, simTime: number) => void,
  ) {
    this.onFixedUpdate = onFixedUpdate;
    this.onRender = onRender;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.paused = false;
    this.lastTimeMs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  pause(): void {
    this.paused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resume(): void {
    if (!this.running) {
      this.start();
      return;
    }
    if (!this.paused) return;
    this.paused = false;
    this.lastTimeMs = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    this.pause();
  }

  resetSimTime(time = 0): void {
    this.simTime = time;
    this.accumulator = 0;
  }

  getSimTime(): number {
    return this.simTime;
  }

  stepDeterministic(steps: number): void {
    for (let i = 0; i < steps; i++) {
      this.simTime += this.fixedStep;
      this.onFixedUpdate(this.fixedStep, this.simTime);
    }
  }

  renderNow(): void {
    this.onRender(this.fixedStep, this.simTime);
  }

  private readonly tick = (nowMs: number): void => {
    if (!this.running || this.paused) return;

    const rawDt = Math.max(0, (nowMs - this.lastTimeMs) / 1000);
    this.lastTimeMs = nowMs;
    const clampedDt = Math.min(rawDt, 0.1);
    this.accumulator += clampedDt;

    while (this.accumulator >= this.fixedStep) {
      this.simTime += this.fixedStep;
      this.onFixedUpdate(this.fixedStep, this.simTime);
      this.accumulator -= this.fixedStep;
    }

    this.onRender(clampedDt > 0 ? clampedDt : this.fixedStep, this.simTime);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
