import { DesktopInput } from './Desktop';
import { TouchInput } from './Touch';

export interface InputSnapshot {
  moveX: number; // -1 left .. +1 right
  moveY: number; // -1 backward .. +1 forward
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  jetpackHeld: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
  zoomDelta: number;
  resetCamera: boolean;
}

export class InputManager {
  readonly desktop: DesktopInput;
  readonly touch: TouchInput;
  private enabled = true;

  constructor(canvas: HTMLElement) {
    this.desktop = new DesktopInput(canvas);
    this.touch = new TouchInput(canvas);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.desktop.resetTransient();
      this.touch.resetTransient();
    }
  }

  sample(): InputSnapshot {
    if (!this.enabled) {
      this.desktop.consumeLookAndButtons();
      this.touch.consumeLookAndButtons();
      return {
        moveX: 0,
        moveY: 0,
        sprint: false,
        jumpHeld: false,
        jumpPressed: false,
        jetpackHeld: false,
        lookDeltaX: 0,
        lookDeltaY: 0,
        zoomDelta: 0,
        resetCamera: false,
      };
    }

    const d = this.desktop.sample();
    const t = this.touch.sample();

    let moveX = d.moveX + t.moveX;
    let moveY = d.moveY + t.moveY;
    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    return {
      moveX,
      moveY,
      sprint: d.sprint || t.sprint,
      jumpHeld: d.jumpHeld || t.jumpHeld,
      jumpPressed: d.jumpPressed || t.jumpPressed,
      jetpackHeld: d.jetpackHeld || t.jetpackHeld,
      lookDeltaX: d.lookDeltaX + t.lookDeltaX,
      lookDeltaY: d.lookDeltaY + t.lookDeltaY,
      zoomDelta: d.zoomDelta + t.zoomDelta,
      resetCamera: d.resetCamera || t.resetCamera,
    };
  }

  dispose(): void {
    this.desktop.dispose();
    this.touch.dispose();
  }
}
