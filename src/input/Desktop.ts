import type { InputSnapshot } from './Input';

export class DesktopInput {
  private readonly keys = new Set<string>();
  private readonly target: HTMLElement;

  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lookDeltaX = 0;
  private lookDeltaY = 0;
  private zoomDelta = 0;
  private jumpPressed = false;
  private resetCamera = false;

  constructor(target: HTMLElement) {
    this.target = target;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    target.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    target.addEventListener('wheel', this.onWheel, { passive: false });
  }

  resetTransient(): void {
    this.keys.clear();
    this.dragging = false;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.zoomDelta = 0;
    this.jumpPressed = false;
    this.resetCamera = false;
  }

  consumeLookAndButtons(): void {
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.zoomDelta = 0;
    this.jumpPressed = false;
    this.resetCamera = false;
  }

  sample(): InputSnapshot {
    const forward =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const right =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    const spaceHeld = this.keys.has('Space');
    const jetKeyHeld = this.keys.has('KeyF') || this.keys.has('KeyE');

    const snap: InputSnapshot = {
      moveX: right,
      moveY: forward,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpHeld: spaceHeld,
      jumpPressed: this.jumpPressed,
      jetpackHeld: jetKeyHeld,
      lookDeltaX: this.lookDeltaX,
      lookDeltaY: this.lookDeltaY,
      zoomDelta: this.zoomDelta,
      resetCamera: this.resetCamera,
    };

    this.consumeLookAndButtons();
    return snap;
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }
    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    if (e.code === 'Space' && !this.keys.has('Space')) {
      this.jumpPressed = true;
    }
    if (e.code === 'KeyR' && !this.keys.has('KeyR')) {
      this.resetCamera = true;
    }
    this.keys.add(e.code);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onBlur = (): void => {
    this.resetTransient();
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    if (e.button !== 0 && e.button !== 2) return;
    this.dragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.lookDeltaX += dx * 0.0055;
    this.lookDeltaY += dy * 0.0045;
  };

  private readonly onMouseUp = (): void => {
    this.dragging = false;
  };

  private readonly onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.zoomDelta += Math.sign(e.deltaY) * 0.35;
  };

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.target.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.target.removeEventListener('wheel', this.onWheel);
  }
}
