import * as THREE from 'three'
import { display, presets, type Level } from './core/renderer'
import { Batch } from './world/batch'
import { atmosphere } from './world/sky'
import { ground, storefronts } from './world/streets'
import { props } from './world/props'
import { bay } from './world/bay'
import { trees } from './world/trees'
import { Controls } from './input/controls'
import { player } from './character/controller'
import { imports, settings } from './ui/hud'
import './ui/style.css'

const view = document.querySelector<HTMLElement>('#view')!
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(53, 1, 0.045, 275)
const screen = display(view, camera)
const controls = new Controls(view)
const sky = atmosphere(scene)
const city = new Batch()
ground(city)
storefronts(city)
props(city)
const foliage = trees(scene, city)
city.flush(scene)
bay(scene)
const pilot = player(scene, controls, city.obstacles)
const updateExternal = imports(pilot.root)
const mobile = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
let ready = false
function quality(level: Level) {
  const { shadow, density, far } = presets[level]
  ready = screen.configure(level)
  sky.sun.shadow.map?.dispose()
  sky.sun.shadow.map = null
  sky.sun.shadow.mapSize.setScalar(shadow || 512)
  sky.fog.far = far * 0.93
  foliage.density(density)
  pilot.root.traverse(node => { if (node.name === 'outline') node.visible = level !== 'low' })
}
const hud = settings(mobile ? 'medium' : 'high', quality, sky.light)
let time = 0
function draw(dt: number, steps = 1) {
  if (!ready) return
  for (let step = 0; step < steps; step++) {
    time += dt
    pilot.update(dt, time)
    updateExternal(dt)
  }
  pilot.follow(camera)
  sky.update(camera, pilot.root.position, time)
  foliage.update(time, pilot.root.position)
  const info = screen.render(scene)
  if (info) hud(pilot.root.position, controls.yaw, pilot.power, info.calls, info.triangles)
  return info
}
if (import.meta.env.MODE === 'verify') {
  Object.assign(window, { shot: (steps: number) => draw(1 / 60, steps) })
} else {
  let last = performance.now()
  function frame(now: number) {
    draw(Math.max(0, Math.min(0.05, (now - last) / 1000)))
    last = now
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
