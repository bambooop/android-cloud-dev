import * as THREE from 'three'
import type { Controls } from '../input/controls'
import { paint } from '../world/batch'
import { coast, terrain } from '../world/layout'
import { hero } from './hero'

export function player(scene: THREE.Scene, controls: Controls, obstacles: THREE.Box3[]) {
  const avatar = hero()
  const root = avatar.root
  const position = root.position
  position.set(-8, 0, 30)
  root.rotation.y = Math.PI
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.75), new THREE.MeshBasicMaterial({
    map: paint(64, 64, ctx => {
      const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
      fade.addColorStop(0, '#13183fd6')
      fade.addColorStop(1, '#18194200')
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, 64, 64)
    }), transparent: true, depthWrite: false,
  }))
  contact.rotation.x = -Math.PI / 2
  scene.add(root, contact)
  let lift = 0, speed = 0, grounded = true, power = 1, overheated = false
  const aim = new THREE.Vector3(), ray = new THREE.Ray(), hit = new THREE.Vector3()
  const delta = new THREE.Vector3()
  const near = (box: THREE.Box3) => position.x > box.min.x - 0.25 && position.x < box.max.x + 0.25 &&
    position.z > box.min.z - 0.25 && position.z < box.max.z + 0.25
  function walk(axis: 'x' | 'z', distance: number) {
    const before = position[axis]
    position[axis] = before + distance
    if (obstacles.some(box => box.max.y > position.y + 0.21 && box.min.y < position.y + 1.77 && near(box))) position[axis] = before
  }
  function update(dt: number, time: number) {
    controls.smooth(dt)
    const movement = controls.direction()
    const jet = controls.jet && !overheated
    const pace = controls.sprint ? 7.8 : 4.1
    speed = THREE.MathUtils.damp(speed, movement.length() * (controls.sprint ? 1 : 0.63), 12, dt)
    if (movement.lengthSq() > 0.01) {
      const angle = Math.atan2(movement.x, movement.y) - root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-16 * dt))
    }
    walk('x', movement.x * dt * pace)
    walk('z', movement.y * dt * pace)
    let floor = terrain(position.x, position.z), ceiling = 105
    for (const box of obstacles) {
      if (!near(box)) continue
      if (box.max.y <= position.y + 0.21) floor = Math.max(floor, box.max.y)
      else if (box.min.y >= position.y + 1.77) ceiling = Math.min(ceiling, box.min.y - 1.77)
    }
    if (grounded && controls.jump) lift = 6.8
    controls.jump = false
    if (jet) {
      lift = THREE.MathUtils.damp(lift, 9.5, 5, dt)
      power = Math.max(0, power - dt / 12)
      if (!power) overheated = true
    } else {
      lift = Math.max(-13, lift - 16 * dt)
      power = Math.min(1, power + dt * (grounded ? 0.46 : 0.08))
      if (power > 0.25) overheated = false
    }
    position.y = THREE.MathUtils.clamp(position.y + lift * dt, floor, ceiling)
    if (position.y >= ceiling) lift = Math.min(0, lift)
    if (position.y < -2 || Math.abs(position.x) > 117 || position.z > 80 || position.z < -137) {
      position.set(THREE.MathUtils.clamp(position.x, -112, 112), 0, coast + 2.5)
      lift = floor = 0
      power = 1
      overheated = false
    }
    grounded = position.y <= floor
    if (grounded) lift = 0
    contact.position.set(position.x, floor + 0.027, position.z)
    contact.material.opacity = Math.max(0, 0.72 - (position.y - floor) * 0.24)
    avatar.animate(dt, time, speed, !grounded, jet)
  }
  function follow(camera: THREE.PerspectiveCamera) {
    const { pitch, yaw, zoom } = controls
    const close = Math.max(0, 1 - (zoom - 1.42) / 2.36)
    aim.copy(position)
    aim.y += 1.22 + close * 0.22
    const elevation = pitch + Math.min(0.105, Math.max(0, position.y - 1) * 0.009)
    delta.set(-Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), Math.cos(yaw) * Math.cos(elevation))
    ray.set(aim, delta)
    let range = zoom * (camera.aspect < 0.9 ? 1.14 : 1)
    for (const box of obstacles) {
      if (ray.intersectBox(box, hit)) range = Math.min(range, Math.max(0.45, hit.distanceTo(aim) - 0.17))
    }
    camera.position.copy(aim).addScaledVector(delta, range)
    camera.position.y = Math.max(camera.position.z < coast ? -1.6 : 0.21, camera.position.y)
    camera.lookAt(aim)
  }
  return { root, update, follow, get power() { return power } }
}
