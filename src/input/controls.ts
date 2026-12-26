import { Vector2 } from 'three'

export class Controls {
  private keys = new Set<string>()
  private fingers = new Map<number, Vector2>()
  private stick = new Vector2()
  readonly motion = new Vector2()
  yaw = 0.108
  pitch = 0.075
  private targetYaw = this.yaw
  private targetPitch = this.pitch
  sensitivity = 1
  invertYaw = false
  invertPitch = false
  zoom = 3.78
  jump = false

  constructor(view: HTMLElement) {
    const pad = document.querySelector<HTMLElement>('#stick')!
    const knob = pad.firstElementChild as HTMLElement
    const actions = document.querySelectorAll<HTMLButtonElement>('[data-key]')
    const press = (code: string, held: boolean) => {
      if (held && code === 'Space' && !this.keys.has(code)) this.jump = true
      if (held && code === 'KeyR') {
        this.reset()
        this.zoom = 3.78
      }
      if (held) this.keys.add(code)
      else this.keys.delete(code)
      actions.forEach(button => button.classList.toggle('pressed', this.keys.has(button.dataset.key!)))
    }
    window.addEventListener('keydown', event => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return
      if (event.code === 'Space') event.preventDefault()
      press(event.code, true)
    })
    window.addEventListener('keyup', event => press(event.code, false))
    actions.forEach(button => {
      button.onpointerdown = event => {
        button.setPointerCapture(event.pointerId)
        press(button.dataset.key!, true)
      }
      button.onlostpointercapture = () => press(button.dataset.key!, false)
    })
    const drag = (event: PointerEvent) => {
      const rect = pad.getBoundingClientRect()
      const radius = rect.width * 0.34
      this.stick.set(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2)
        .divideScalar(radius).clampLength(0, 1)
      knob.style.transform = `translate(${this.stick.x * radius}px,${this.stick.y * radius}px)`
    }
    pad.onpointerdown = event => { pad.setPointerCapture(event.pointerId); drag(event) }
    pad.onpointermove = event => { if (pad.hasPointerCapture(event.pointerId)) drag(event) }
    pad.onlostpointercapture = () => { this.stick.set(0, 0); knob.style.transform = '' }
    const pinch = () => {
      const [first, second] = this.fingers.values()
      return first.distanceTo(second)
    }
    view.onpointerdown = event => {
      if (this.fingers.size >= 2) return
      if (event.pointerType === 'touch' && (event.clientX < innerWidth / 2 ||
        (event.clientX > innerWidth - 166 && event.clientY > innerHeight - 166))) return
      view.setPointerCapture(event.pointerId)
      this.fingers.set(event.pointerId, new Vector2(event.clientX, event.clientY))
    }
    view.onpointermove = event => {
      const previous = this.fingers.get(event.pointerId)
      if (!previous) return
      if (this.fingers.size === 1) {
        const gain = 0.005 * this.sensitivity
        this.targetYaw += (event.clientX - previous.x) * gain * (this.invertYaw ? -1 : 1)
        this.targetPitch = Math.max(-0.65, Math.min(1.22,
          this.targetPitch + (event.clientY - previous.y) * gain * (this.invertPitch ? -1 : 1)))
        previous.set(event.clientX, event.clientY)
      } else {
        const before = pinch()
        previous.set(event.clientX, event.clientY)
        this.scale((before - pinch()) * 0.014)
      }
    }
    view.onlostpointercapture = event => this.fingers.delete(event.pointerId)
    view.onwheel = event => { event.preventDefault(); this.scale(event.deltaY * 0.003) }
    window.addEventListener('blur', () => {
      this.keys.clear()
      this.fingers.clear()
      this.jump = false
      this.stick.set(0, 0)
      knob.style.transform = ''
      actions.forEach(button => button.classList.remove('pressed'))
    })
  }

  reset(yaw = 0.108, pitch = 0.075) {
    this.targetYaw = this.yaw = yaw
    this.targetPitch = this.pitch = pitch
  }

  smooth(dt: number) {
    const weight = 1 - Math.exp(-21 * dt)
    this.yaw += (this.targetYaw - this.yaw) * weight
    this.pitch += (this.targetPitch - this.pitch) * weight
  }

  private scale(delta: number) { this.zoom = Math.max(1.42, Math.min(8, this.zoom + delta)) }
  get jet() { return this.keys.has('KeyE') }
  get sprint() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') }

  direction() {
    const held = (code: string) => Number(this.keys.has(code))
    const right = held('KeyD') - held('KeyA') + this.stick.x
    const ahead = held('KeyW') - held('KeyS') - this.stick.y
    const cosine = Math.cos(this.yaw), sine = Math.sin(this.yaw)
    return this.motion.set(right * cosine + ahead * sine, right * sine - ahead * cosine).clampLength(0, 1)
  }
}
