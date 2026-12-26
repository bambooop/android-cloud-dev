import assert from 'node:assert/strict'
import * as THREE from 'three'
import { gait } from '../src/character/gait.ts'

function joint(parent, east, up) {
  const bone = new THREE.Group()
  parent.add(bone)
  bone.position.set(east, up, 0)
  return bone
}

function check(velocity, scale, facing, turnRate) {
  const root = new THREE.Group()
  const model = joint(root, 0, 0)
  model.scale.setScalar(scale)
  if (facing < 0) model.rotation.y = Math.PI
  const hips = joint(model, 0, 0.85)
  const limbs = [-1, 1].map(side => {
    const thigh = joint(hips, side * 0.089, 0)
    const shin = joint(thigh, 0, -0.398)
    const shoe = joint(shin, 0, -0.344)
    const arm = joint(hips, side * 0.18, 0.34)
    const sleeve = joint(arm, side * 0.26, 0)
    return { thigh, shin, shoe, arm, sleeve }
  })
  const pose = gait(hips, limbs, scale, facing)
  const dt = 1 / 240
  const { shoe, shin } = limbs[0]
  let previous, samples = 0, midStances = 0, drift = 0
  for (let frame = 0; frame < 1440; frame++) {
    const pace = frame < 240 ? 7.8 : velocity
    const distance = pace * dt
    root.rotation.y += dt * turnRate
    root.translateZ(distance)
    pose({ root, dt, time: frame * dt, distance, speed: pace / 7.8, airborne: false, flying: false })
    if (frame < 240) continue
    const heel = shoe.localToWorld(new THREE.Vector3(0, -0.108, -0.095 * 0.742 * facing))
    const toe = shoe.localToWorld(new THREE.Vector3(0, -0.108, 0.23 * 0.742 * facing))
    const clearance = Math.min(heel.y, toe.y)
    assert.ok(clearance > -1e-8, `foot below floor: ${clearance}`)
    if (clearance > 1e-12) {
      previous = undefined
      continue
    }
    if (previous) {
      drift = Math.max(drift, Math.min(heel.distanceTo(previous.heel), toe.distanceTo(previous.toe)))
      samples++
    }
    previous = { heel, toe }
    const ankle = root.worldToLocal(shoe.getWorldPosition(new THREE.Vector3()))
    if (Math.max(heel.y, toe.y) < 1e-12 && Math.abs(ankle.z) < 0.01) {
      const bend = Math.abs(THREE.MathUtils.radToDeg(shin.rotation.x))
      assert.ok(bend >= 5 && bend <= 10, `mid-stance knee: ${bend}° at ${velocity} m/s`)
      midStances++
    }
  }
  assert.ok(samples > 50 && midStances > 0, 'missing ground contacts')
  assert.ok(drift < 1e-8, `support foot moved ${drift} m`)
  console.log(`${velocity} m/s, scale ${scale}, facing ${facing}, turn ${turnRate}: ${samples} contacts, max drift ${drift} m`)
}

for (const velocity of [0.09, 0.5, 1.2, 2.2, 4.1, 7.8]) {
  for (const turnRate of [0, 0.42]) {
    check(velocity, 1, 1, turnRate)
    check(velocity, 1.15, -1, turnRate)
  }
}
