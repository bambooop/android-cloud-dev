import type { Vector3 } from 'three'
import type { Level } from '../core/renderer'
import type { loadCharacter } from '../character/external'

const get = (selector: string) => document.querySelector<HTMLElement>(selector)!
const map = document.querySelector<HTMLCanvasElement>('#map canvas')!.getContext('2d')!

function drawMap(position: Vector3, yaw: number) {
  map.fillStyle = '#86ddcd'
  map.fillRect(0, 0, 256, 256)
  map.save()
  map.translate(128 - position.x * 5, 128 - position.z * 5)
  map.scale(5, 5)
  map.fillStyle = '#dfeae2'
  map.fillRect(-70, -70, 140, 155)
  map.fillStyle = '#faf9ec'
  map.fillRect(-5.3, -70, 10.6, 155)
  map.fillRect(-65, -12, 130, 8)
  for (const side of [-1, 1]) {
    map.fillRect(side * 27 - 2, -70, 4, 155)
    for (let lot = -6; lot <= 6; lot++) {
      for (let row = 0; row < 2; row++) {
        if (lot === -1) continue
        map.fillStyle = '#b0c7cb'
        map.fillRect(side * (17.5 + row * 20) - 6, lot * 10 - 2.6, 12, 9.3)
      }
      map.fillStyle = lot % 3 ? '#ecabbb' : '#6cc69b'
      map.beginPath()
      map.arc(side * 6.13, (side < 0 ? 25 : 30) - lot * 9.6, 1.7, 0, Math.PI * 2)
      map.fill()
    }
  }
  map.restore()
  map.save()
  map.translate(128, 128)
  map.rotate(yaw)
  map.fillStyle = '#19acff44'
  map.fill(new Path2D('M0 0L-45 -64Q0 -90 45 -64Z'))
  const arrow = new Path2D('M0 -25L19 18L0 11L-19 18Z')
  map.fillStyle = '#0582de'
  map.strokeStyle = '#fff'
  map.lineWidth = 5
  map.lineJoin = 'round'
  map.stroke(arrow)
  map.fill(arrow)
  map.restore()
}

export function selector(attribute: string, onChange: (value: string) => void) {
  const buttons = document.querySelectorAll<HTMLButtonElement>(`[data-${attribute}]`)
  const select = (value: string) => {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset[attribute] === value)))
    onChange(value)
  }
  buttons.forEach(button => button.onclick = () => select(button.dataset[attribute]!))
  return select
}

export function settings(initial: Level, quality: (value: Level) => void, light: (sunset: boolean) => void) {
  const toggle = get('#toggle'), panel = get('#settings')
  const open = (show: boolean) => {
    toggle.setAttribute('aria-expanded', String(show))
    panel.hidden = !show
  }
  toggle.onclick = () => open(panel.hidden)
  get('#view').addEventListener('pointerdown', () => open(false))
  window.addEventListener('keydown', event => { if (event.code === 'Escape') open(false) })
  selector('time', value => {
    get('#time b').textContent = value === 'day' ? '14:30' : '18:15'
    light(value === 'sunset')
  })
  selector('level', value => quality(value as Level))(initial)
  const power = get('#power'), stats = get('#stats')
  let last = performance.now(), frames = 0, lastMap = 0
  return (position: Vector3, yaw: number, energy: number, calls: number, triangles: number) => {
    const now = performance.now()
    frames++
    if (now - lastMap > 66) {
      drawMap(position, yaw)
      power.style.transform = `scaleX(${energy})`
      lastMap = now
    }
    if (now - last >= 500) {
      stats.textContent = `${Math.round(frames * 1000 / (now - last))} FPS · ${calls} 次绘制 · ${Math.round(triangles / 1000)}k 面`
      last = now
      frames = 0
    }
  }
}

export function imports(actor: import('three').Group) {
  const file = document.querySelector<HTMLInputElement>('#file')!
  const original = [...actor.children]
  const status = get('#status')
  let external: Awaited<ReturnType<typeof loadCharacter>> | undefined
  let revision = 0
  get('#load').onclick = () => file.click()
  const restore = () => {
    revision++
    external?.dispose()
    external = undefined
    original.forEach(piece => piece.visible = true)
    status.textContent = ''
  }
  get('#default').onclick = restore
  file.onchange = async () => {
    const selected = file.files?.[0]
    if (!selected) return
    file.value = ''
    const id = ++revision
    status.textContent = '正在加载角色…'
    try {
      const { loadCharacter } = await import('../character/external')
      const next = await loadCharacter(selected, percent => {
        if (id === revision) status.textContent = `加载中 ${percent}%`
      })
      if (id !== revision) return next.dispose()
      external?.dispose()
      external = next
      original.forEach(piece => piece.visible = false)
      actor.add(next.model)
      status.textContent = selected.name
    } catch {
      if (id !== revision) return
      restore()
      status.textContent = '模型无法读取，已恢复默认角色。'
    }
  }
  return (dt: number) => external?.update(dt)
}
