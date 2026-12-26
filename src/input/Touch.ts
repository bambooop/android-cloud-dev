import type { InputSnapshot } from './Input';

export class TouchInput {
  private readonly target: HTMLElement;
  private readonly activePointers = new Map<number, { x: number; y: number }>();

  private moveX = 0;
  private moveY = 0;
  private sprint = false;
  private jumpHeld = false;
  private jumpPressed = false;
  private jetpackHeld = false;
  private lookDeltaX = 0;
  private lookDeltaY = 0;
  private zoomDelta = 0;
  private resetCamera = false;
  private lastPinchDistance: number | null = null;

  constructor(target: HTMLElement) {
    this.target = target;
    target.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  setJoystick(x: number, y: number): void {
    this.moveX = Math.max(-1, Math.min(1, x));
    this.moveY = Math.max(-1, Math.min(1, y));
  }

  setSprint(active: boolean): void {
    this.sprint = active;
  }

  setJump(held: boolean, justPressed = false): void {
    this.jumpHeld = held;
    if (justPressed) this.jumpPressed = true;
  }

  setJetpack(held: boolean): void {
    this.jetpackHeld = held;
  }

  triggerResetCamera(): void {
    this.resetCamera = true;
  }

  resetTransient(): void {
    this.activePointers.clear();
    this.moveX = 0;
    this.moveY = 0;
    this.sprint = false;
    this.jumpHeld = false;
    this.jumpPressed = false;
    this.jetpackHeld = false;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.zoomDelta = 0;
    this.resetCamera = false;
    this.lastPinchDistance = null;
  }

  consumeLookAndButtons(): void {
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.zoomDelta = 0;
    this.jumpPressed = false;
    this.resetCamera = false;
  }

  sample(): InputSnapshot {
    const snap: InputSnapshot = {
      moveX: this.moveX,
      moveY: this.moveY,
      sprint: this.sprint,
      jumpHeld: this.jumpHeld,
      jumpPressed: this.jumpPressed,
      jetpackHeld: this.jetpackHeld,
      lookDeltaX: this.lookDeltaX,
      lookDeltaY: this.lookDeltaY,
      zoomDelta: this.zoomDelta,
      resetCamera: this.resetCamera,
    };
    this.consumeLookAndButtons();
    return snap;
  }

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType !== 'touch') return;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      this.lastPinchDistance = this.computePinchDistance();
    }
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'touch') return;
    const prev = this.activePointers.get(e.pointerId);
    if (!prev) return;

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (this.activePointers.size === 1) {
      this.lookDeltaX += dx * 0.0065;
      this.lookDeltaY += dy * 0.0052;
    } else if (this.activePointers.size === 2) {
      const dist = this.computePinchDistance();
      if (this.lastPinchDistance !== null && dist !== null) {
        const delta = this.lastPinchDistance - dist;
        this.zoomDelta += delta * 0.012;
      }
      this.lastPinchDistance = dist;
    }
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    if (e.pointerType !== 'touch') return;
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDistance = null;
    }
  };

  private computePinchDistance(): number | null {
    if (this.activePointers.size < 2) return null;
    const pts = Array.from(this.activePointers.values());
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  dispose(): void {
    this.target.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }
}
