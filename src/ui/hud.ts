import type { Vector3 } from 'three'
import type { Level } from '../core/renderer'
import type { Controls } from '../input/controls'
import { avenues, crossStreets, bridge, coast, lots } from '../world/layout'
import type { loadCharacter } from '../character/external'

const get = (selector: string) => document.querySelector<HTMLElement>(selector)!
const map = document.querySelector<HTMLCanvasElement>('#map canvas')!.getContext('2d')!

function drawMap(position: Vector3, yaw: number) {
  map.fillStyle = '#86ddcd'
  map.fillRect(0, 0, 256, 256)
  map.save()
  const scale = 2.45 - Math.min(1.35, Math.max(0, position.y) / 32)
  map.translate(128 - position.x * scale, 128 - position.z * scale)
  map.scale(scale, scale)
  map.fillStyle = '#dfeae2'
  map.fillRect(-115, coast, 230, 78 - coast)
  map.fillStyle = '#ffdb91'
  map.fillRect(-115, coast, 230, 13)
  map.fillStyle = '#faf9ec'
  for (const east of avenues) map.fillRect(east - 5, -56, 10, 134)
  for (const south of crossStreets) map.fillRect(-115, south - 4, 230, 8)
  map.fillStyle = '#e37458'
  map.fillRect(-115, bridge - 4, 230, 8)
  map.fillStyle = '#fffbdd'
  map.fillRect(-115, bridge - 2, 230, 4)
  map.fillStyle = '#9db7c2'
  for (const { east, south, width, depth } of lots) map.fillRect(east - width / 2, south - depth / 2, width, depth)
  for (const side of [-1, 1]) {
    map.fillStyle = '#fff9ef'
    map.fillRect(side > 0 ? 33 : -115, 23, 82, 8)
    for (let lot = -2; lot <= 7; lot++) {
      if (lot >= 3 && lot <= 5) continue
      map.fillStyle = '#a0b7bc'
      map.fillRect(side * 17.5 - 6, 32 - lot * 10 - 4.5, 12, 9)
      map.fillStyle = lot % 3 ? '#ecabbb' : '#6cc69b'
      map.beginPath()
      map.arc(side * 6.13, (side < 0 ? 25 : 30) - lot * 9.6, 1.7, 0, Math.PI * 2)
      map.fill()
    }
  }
  map.fillStyle = '#287c87'
  map.textAlign = 'center'
  map.font = 'bold 8px sans-serif'
  const anchor = Math.max(-84, Math.min(84, position.x))
  map.fillText('跨海大桥', anchor, bridge - 7)
  map.fillText('海滨广场', anchor, coast + 9)
  map.fillText('东西大道', anchor, -5)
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

export function settings(initial: Level, quality: (value: Level) => void, light: (sunset: boolean) => void, controls: Controls) {
  const input = (id: string) => document.querySelector<HTMLInputElement>(id)!
  const gain = input('#gain')
  gain.oninput = () => {
    controls.sensitivity = gain.valueAsNumber / 100
    get('#percent').textContent = `${gain.value}%`
  }
  input('#yaw').onchange = () => controls.invertYaw = input('#yaw').checked
  input('#pitch').onchange = () => controls.invertPitch = input('#pitch').checked
  const title = get('#district strong'), subtitle = get('#district small')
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
      const district = position.z < -97 ? ['跨海大桥', 'BAY BRIDGE'] : position.z < -60 ? ['海滨广场', 'SAKURA QUAY'] :
        Math.abs(position.z + 8) < 8 ? ['东西大道', 'CENTRAL BLVD'] : Math.abs(position.x) > 24 ? ['晴海新城', 'BAY DISTRICT'] : ['晴海商店街', 'HARUMI AVENUE']
      if (title.textContent !== district[0]) {
        title.textContent = district[0]
        subtitle.textContent = district[1]
      }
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
