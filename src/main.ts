import * as THREE from 'three'
import { display, presets, type Level } from './core/renderer'
import { Batch, lighting } from './world/batch'
import { district, fountain } from './world/district'
import { atmosphere } from './world/sky'
import { ground, storefronts } from './world/streets'
import { props, shade } from './world/props'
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
const detail = new Batch()
ground(city, detail)
city.solid = true
const shops = storefronts(city, detail)
props(city, detail)
district(city, detail)
const spray = fountain(scene, city)
const foliage = trees(scene, city, detail)
bay(scene, city, detail, shops, sky.uniforms)
city.flush(scene)
detail.flush(scene, true)
const pilot = player(scene, controls, [...city.obstacles, ...detail.obstacles])
const updateExternal = imports(pilot.root)
const mobile = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
let ready = false
let evening = false, richness = 2
function light(sunset: boolean) {
  evening = sunset
  sky.light(sunset)
  lighting(sunset, richness)
  shops.signs.color.setScalar(sunset ? 1.68 : 1)
}
function quality(level: Level) {
  const { shadow, density, far } = presets[level]
  ready = screen.configure(level)
  sky.sun.shadow.map?.dispose()
  sky.sun.shadow.map = null
  sky.sun.shadow.mapSize.setScalar(shadow || 512)
  sky.fog.far = far * 0.916
  sky.uniforms.farClip.value = far
  richness = density
  light(evening)
  foliage.density(density)
  shade.visible = shadow === 0
  pilot.shadows(shadow > 0)
  pilot.root.traverse(node => { if (node.name === 'outline') node.visible = level !== 'low' })
}
const hud = settings(mobile ? 'medium' : 'high', quality, light, controls)
let time = 0
function simulate(dt: number, steps: number) {
  for (let step = 0; step < steps; step++) {
    time += dt
    pilot.update(dt, time)
    updateExternal(dt)
  }
}
function draw(dt: number, steps = 1) {
  if (!ready) return
  simulate(dt, steps)
  pilot.follow(camera)
  city.update(pilot.root.position, 20 + richness * 17, camera)
  detail.update(pilot.root.position, 5 + richness * 9, camera)
  sky.update(camera, pilot.root.position, time)
  foliage.update(time, pilot.root.position)
  spray(time, pilot.root.position, richness)
  const info = screen.render(scene)
  if (info) hud(pilot.root.position, controls.yaw, pilot.power, info.calls, info.triangles)
  return info
}
if (import.meta.env.MODE === 'verify') {
  Object.assign(window, {
    shot: (steps: number) => draw(1 / 60, steps),
    visit(east: number, up: number, south: number, yaw: number, pitch: number) {
      pilot.root.position.set(east, up, south)
      pilot.root.rotation.y = Math.PI
      controls.reset(yaw, pitch)
    },
    sample(steps = 0) {
      simulate(1 / 60, steps)
      pilot.follow(camera)
      sky.update(camera, pilot.root.position, time)
      return { yaw: controls.yaw, pitch: controls.pitch, position: pilot.root.position.toArray(),
        camera: camera.position.toArray(), target: sky.sun.target.position.toArray() }
    },
  })
} else {
  let last = performance.now()
  function frame(now: number) {
    draw(Math.max(0, Math.min(0.05, (now - last) / 1000)))
    last = now
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
