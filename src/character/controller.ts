import * as THREE from 'three'
import type { Controls } from '../input/controls'
import { paint } from '../world/batch'
import { coast } from '../world/layout'
import { collision } from '../world/collision'
import { hero } from './hero'
import type { Character } from './external'

export function player(scene: THREE.Scene, controls: Controls, obstacles: THREE.Box3[]) {
  const avatar = hero()
  const root = new THREE.Group()
  root.add(avatar.root)
  let external: Character | undefined
  function equip(next?: Character) {
    external?.dispose()
    external = next
    avatar.root.visible = !next
    if (next) root.add(next.model)
  }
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
  const world = collision(obstacles)
  const aim = new THREE.Vector3()
  const delta = new THREE.Vector3()
  let realShadow = true
  function update(dt: number, time: number) {
    controls.smooth(dt)
    const movement = controls.direction()
    const jet = controls.jet && !overheated
    const pace = controls.sprint ? 7.8 : 4.1
    const distance = world.move(position, movement.x * dt * pace, movement.y * dt * pace)
    speed = THREE.MathUtils.damp(speed, Math.min(1, distance / Math.max(dt * 7.8, 0.00001)), 20, dt)
    if (movement.lengthSq() > 0) {
      const angle = Math.atan2(movement.x, movement.y) - root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-16 * dt))
    }
    let { floor, ceiling } = world.limits(position)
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
    if (grounded && lift <= 0 && position.y - floor <= 0.1) position.y = floor
    position.y = THREE.MathUtils.clamp(position.y + lift * dt, floor, ceiling)
    if (position.y >= ceiling) lift = Math.min(0, lift)
    if (position.y < -2 || Math.abs(position.x) > 117 || position.z > 80 || position.z < -137) {
      position.set(THREE.MathUtils.clamp(position.x, -112, 112), 0, coast + 2.45)
      lift = floor = 0
      power = 1
      overheated = false
    }
    grounded = position.y <= floor
    if (grounded) lift = 0
    contact.position.set(position.x, floor + 0.027, position.z)
    const weight = 1 - THREE.MathUtils.smoothstep(position.y - floor, 0, 1.65)
    contact.scale.setScalar((realShadow ? 0.65 : 0.92) * weight)
    contact.material.opacity = weight * (realShadow ? 0.31 : 0.63)
    contact.visible = weight > 0
    const motion = { root, dt, time, distance, speed, airborne: !grounded, flying: jet }
    avatar.animate(motion)
    external?.animate(motion)
  }
  function follow(camera: THREE.PerspectiveCamera) {
    const { pitch, yaw, zoom } = controls
    const close = Math.max(0, 1 - (zoom - 1.42) / 2.36)
    aim.copy(position)
    aim.y += 1.22 + close * 0.22
    const elevation = pitch + Math.min(0.105, Math.max(0, position.y - 1) * 0.009)
    delta.set(-Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), Math.cos(yaw) * Math.cos(elevation))
    const range = world.cameraRange(aim, delta, zoom * (camera.aspect < 0.9 ? 1.14 : 1), camera)
    root.visible = range > 0.64
    camera.position.copy(aim).addScaledVector(delta, range)
    camera.lookAt(aim.sub(delta))
  }
  return { root, equip, update, follow, shadows(enabled: boolean) { realShadow = enabled }, get power() { return power } }
}
