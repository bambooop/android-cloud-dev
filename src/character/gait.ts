import * as THREE from 'three'

export interface Motion {
  root: THREE.Group
  dt: number
  time: number
  distance: number
  speed: number
  airborne: boolean
  flying: boolean
}

interface Limb {
  thigh: THREE.Object3D
  shin: THREE.Object3D
  shoe: THREE.Object3D
  arm: THREE.Object3D
  sleeve: THREE.Object3D
}

const down = new THREE.Vector3(0, -1, 0)
const vertical = new THREE.Vector3(0, 1, 0)
const lateral = new THREE.Vector3(1, 0, 0)
const forward = new THREE.Vector3(0, 0, 1)
const { clamp, smoothstep } = THREE.MathUtils

function alignment(bone: THREE.Object3D) {
  return new THREE.Quaternion().setFromUnitVectors(bone.position.clone().normalize(), down)
}

export function gait(hips: THREE.Object3D, limbs: Limb[], scale = 1, facing = 1, floor = 0) {
  const origin = hips.position.clone()
  const legs = limbs.map(limb => {
    const { thigh, shin, shoe, sleeve } = limb
    const rest = thigh.position.clone().add(shin.position).add(shoe.position)
    return {
      ...limb, rest, side: Math.sign(thigh.position.x) * facing,
      upper: shin.position.length(), lower: shoe.position.length(), sole: origin.y + rest.y - floor,
      thighAlign: alignment(shin), shinAlign: alignment(shoe), armAlign: alignment(sleeve),
      target: new THREE.Vector3(), delta: new THREE.Vector3(), release: new THREE.Vector3(), roll: 0, yaw: 0,
    }
  })
  const length = Math.min(...legs.map(leg => leg.upper + leg.lower))
  if (!(length > 0)) throw new Error('角色腿部骨骼长度异常')
  const anchor = new THREE.Vector3(), pivot = new THREE.Vector3()
  const basis = new THREE.Quaternion(), rotation = new THREE.Quaternion()
  let planted = 0, heading = 0, phase = 0, stride = 0, period = 1, activity = 0

  return ({ root, distance, dt, time, speed, airborne, flying }: Motion) => {
    const moving = !airborne && distance > 0 && dt > 0
    const idle = Math.sin(time * 2.5)
    if (moving) {
      const velocity = distance / dt
      const stepHalfLength = length * Math.min(0.42, velocity / (2.2 + 0.8 * velocity))
      const starting = !stride
      stride = 2 * stepHalfLength
      const cadence = 2.35 + 1.75 * Math.min(1, velocity / 7.8)
      const nextPeriod = Math.max(1, velocity / (cadence * stride * scale))
      if (starting) phase = 0.5
      else if (phase > 1) phase = 1 + (phase - 1) * (nextPeriod - 1) / (period - 1)
      period = nextPeriod
      phase += distance / (scale * stride)
      if (starting || phase >= period) {
        if (!starting) {
          phase -= period
          planted = 1 - planted
        }
        heading = root.rotation.y
        const { rest } = legs[planted]
        anchor.set(rest.x * facing, 0, rest.z * facing + stepHalfLength - phase * stride)
          .multiplyScalar(scale).applyAxisAngle(vertical, heading).add(root.position)
      }
      activity = Math.min(1, activity + dt * 9)
    } else if (dt > 0) {
      activity = airborne ? 0 : Math.max(0, activity - dt * 8)
      if (!activity) stride = 0
    }
    const cycle = phase / period
    const amplitude = stride / (0.84 * length)
    const twist = legs[planted].side * Math.cos(cycle * Math.PI) * amplitude * activity
    const sway = legs[planted].side * Math.sin(cycle * Math.PI) * amplitude * activity
    const lean = flying ? 0.26 : airborne ? 0.12 : speed * 0.15 + idle * 0.009
    hips.position.copy(origin)
    hips.position.x += facing * length * 0.034 * sway
    hips.rotation.set(0, -0.105 * twist, -facing * 0.032 * sway, 'YZX')
    const contact = phase <= 1 ? (2 * phase - 1) ** 2 : 1 - Math.sin(Math.PI * (phase - 1) / (period - 1))
    let height = origin.y - length * 0.059 * contact * amplitude ** 2 * activity
    for (const leg of legs) {
      const { rest, target, delta, release, sole, upper, lower } = leg
      const support = leg === legs[planted] && phase <= 1
      const recovery = (leg === legs[planted] ? phase - 1 : period - 1 + phase) / (2 * period - 1)
      const swing = support ? 0 : Math.sin(Math.PI * recovery) ** 2
      const heel = support ? 1 - smoothstep(phase, 0, 0.27) : smoothstep(recovery, 0.68, 1)
      const toe = support ? smoothstep(phase, 0.68, 1) : 1 - smoothstep(recovery, 0, 0.65)
      leg.roll = facing * (0.24 * toe - 0.16 * heel) * amplitude * activity
      leg.yaw = support && stride ? (heading - root.rotation.y) * (moving ? 1 : activity) : 0
      if (support && stride) {
        target.copy(anchor).sub(root.position).applyAxisAngle(vertical, -root.rotation.y).multiplyScalar(facing / scale)
        release.set(target.x - rest.x, 0, target.z - rest.z - facing * stride * (0.5 - phase))
      } else {
        if (!stride) release.setScalar(0)
        target.copy(rest).addScaledVector(release, 1 - smoothstep(recovery, 0, 0.65))
        target.z -= facing * stride * 0.5 * Math.cos(recovery * Math.PI)
      }
      target.y = rest.y
      if (!moving && dt > 0) target.lerp(rest, 1 - activity)
      const edge = facing * (toe > 0 ? 0.23 : -0.095) * length
      pivot.set(0, sole * (Math.cos(leg.roll) - 1) + edge * Math.sin(leg.roll),
        edge * (1 - Math.cos(leg.roll)) + sole * Math.sin(leg.roll)).applyAxisAngle(vertical, leg.yaw)
      target.add(pivot)
      target.y += swing * length * (0.13 + 0.21 * speed) * amplitude * activity
      delta.copy(leg.thigh.position).applyQuaternion(hips.quaternion).add(hips.position).sub(origin)
      delta.subVectors(target, delta)
      const reachSq = upper ** 2 + lower ** 2 + 2 * upper * lower * Math.cos(0.122)
      height = Math.min(height, origin.y + delta.y + Math.sqrt(Math.max(0, reachSq - delta.x ** 2 - delta.z ** 2)))
    }
    if (!airborne) hips.position.y = height
    for (const leg of legs) {
      const { thigh, shin, shoe, arm, sleeve, side, delta, upper, lower } = leg
      const drop = height - origin.y - delta.y
      const cosine = (delta.x ** 2 + drop ** 2 + delta.z ** 2 - upper ** 2 - lower ** 2) / (2 * upper * lower)
      const knee = airborne ? (flying ? 0.48 : 0.84) - side * 0.23 : Math.acos(clamp(cosine, -1, 1))
      const pitch = airborne ? (flying ? 0.13 : -0.48) + side * 0.29 :
        -Math.atan2(facing * delta.z, Math.hypot(drop, delta.x)) - Math.atan2(lower * Math.sin(knee), upper + lower * Math.cos(knee))
      basis.setFromAxisAngle(forward, airborne ? 0 : Math.atan2(delta.x, drop))
        .multiply(rotation.setFromAxisAngle(lateral, facing * pitch))
      thigh.quaternion.copy(hips.quaternion).invert().multiply(basis).multiply(leg.thighAlign)
      basis.multiply(rotation.setFromAxisAngle(lateral, facing * knee))
      shin.quaternion.copy(leg.thighAlign).invert().multiply(rotation).multiply(leg.shinAlign)
      shoe.quaternion.copy(basis.multiply(leg.shinAlign)).invert()
        .multiply(rotation.setFromAxisAngle(vertical, leg.yaw))
        .multiply(rotation.setFromAxisAngle(lateral, airborne ? facing * 0.29 : leg.roll))
      const lift = airborne ? (flying ? 0.42 : -0.23 + side * 0.58) : side * twist * 0.72 + speed * 0.27
      arm.rotation.set(facing * lift, 0, facing * side * (airborne ? 0.43 : 0.19 + idle * 0.022))
      arm.quaternion.multiply(leg.armAlign)
      sleeve.quaternion.copy(leg.armAlign).invert()
        .multiply(rotation.setFromAxisAngle(lateral, -facing * (airborne ? 0.42 : 0.14 + speed * 0.96))).multiply(leg.armAlign)
    }
    return { lean, twist, idle }
  }
}
