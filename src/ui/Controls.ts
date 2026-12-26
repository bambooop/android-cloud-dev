import type { TouchInput } from '../input/Touch';

export class MobileControlsUI {
  readonly element: HTMLDivElement;
  private readonly touch: TouchInput;
  private readonly joyZone: HTMLDivElement;
  private readonly joyKnob: HTMLDivElement;
  private readonly jumpBtn: HTMLButtonElement;
  private readonly jetBtn: HTMLButtonElement;
  private readonly sprintBtn: HTMLButtonElement;
  private readonly resetBtn: HTMLButtonElement;

  private joyPointerId: number | null = null;
  private sprintToggled = false;
  private readonly maxRadius = 42;

  constructor(container: HTMLElement, touch: TouchInput, initiallyVisible: boolean) {
    this.touch = touch;

    this.element = document.createElement('div');
    this.element.className = 'touch-controls';
    if (initiallyVisible) this.element.classList.add('visible');

    // Bottom-left virtual joystick
    this.joyZone = document.createElement('div');
    this.joyZone.className = 'joystick-zone';
    this.joyKnob = document.createElement('div');
    this.joyKnob.className = 'joystick-knob';
    this.joyZone.appendChild(this.joyKnob);

    // Bottom-right action buttons
    const pad = document.createElement('div');
    pad.className = 'action-pad';

    this.jumpBtn = this.makeButton('touch-btn touch-btn-jump', '跳跃');
    this.jetBtn = this.makeButton('touch-btn touch-btn-jet', '喷气');
    this.sprintBtn = this.makeButton('touch-btn touch-btn-sprint', '冲刺');
    this.resetBtn = this.makeButton('touch-btn touch-btn-reset', '视角');

    pad.append(this.jumpBtn, this.jetBtn, this.sprintBtn, this.resetBtn);
    this.element.append(this.joyZone, pad);
    container.appendChild(this.element);

    this.bindEvents();
  }

  setVisible(visible: boolean): void {
    this.element.classList.toggle('visible', visible);
    if (!visible) {
      this.resetJoystick();
      this.touch.setJump(false);
      this.touch.setJetpack(false);
    }
  }

  private makeButton(className: string, label: string): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.textContent = label;
    return btn;
  }

  private bindEvents(): void {
    this.joyZone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (this.joyPointerId !== null) return;
      this.joyPointerId = e.pointerId;
      this.joyZone.setPointerCapture(e.pointerId);
      this.updateJoystickFromEvent(e);
    });

    this.joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.stopPropagation();
      this.updateJoystickFromEvent(e);
    });

    const endJoy = (e: PointerEvent) => {
      if (e.pointerId !== this.joyPointerId) return;
      e.stopPropagation();
      this.resetJoystick();
    };
    this.joyZone.addEventListener('pointerup', endJoy);
    this.joyZone.addEventListener('pointercancel', endJoy);

    // Jump button
    this.bindHoldButton(
      this.jumpBtn,
      () => this.touch.setJump(true, true),
      () => this.touch.setJump(false, false),
    );

    // Jetpack flight button (hold to fly)
    this.bindHoldButton(
      this.jetBtn,
      () => this.touch.setJetpack(true),
      () => this.touch.setJetpack(false),
    );

    // Sprint toggle button
    this.sprintBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.sprintToggled = !this.sprintToggled;
      this.sprintBtn.classList.toggle('active', this.sprintToggled);
      this.touch.setSprint(this.sprintToggled);
    });

    // Camera reset button
    this.resetBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.resetBtn.classList.add('active');
      this.touch.triggerResetCamera();
      window.setTimeout(() => this.resetBtn.classList.remove('active'), 140);
    });
  }

  private bindHoldButton(
    btn: HTMLButtonElement,
    onDown: () => void,
    onUp: () => void,
  ): void {
    let activeId: number | null = null;
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      activeId = e.pointerId;
      btn.setPointerCapture(e.pointerId);
      btn.classList.add('active');
      onDown();
    });
    const release = (e: PointerEvent) => {
      if (activeId !== null && e.pointerId !== activeId) return;
      e.stopPropagation();
      activeId = null;
      btn.classList.remove('active');
      onUp();
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
  }

  private updateJoystickFromEvent(e: PointerEvent): void {
    const rect = this.joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > this.maxRadius) {
      dx = (dx / dist) * this.maxRadius;
      dy = (dy / dist) * this.maxRadius;
    }
    this.joyKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    this.touch.setJoystick(dx / this.maxRadius, -dy / this.maxRadius);
  }

  private resetJoystick(): void {
    this.joyPointerId = null;
    this.joyKnob.style.transform = 'translate3d(0, 0, 0)';
    this.touch.setJoystick(0, 0);
  }

  dispose(): void {
    this.element.remove();
  }
}
