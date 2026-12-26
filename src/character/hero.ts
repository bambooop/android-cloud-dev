import * as THREE from 'three'
import { Part, makeHead, navy, blue, orange, yellow, ivory, cyan, skin } from './model'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function limbs(body: Part, side: number) {
  const thigh = new Part(body.parent!, side * 0.089)
  thigh.form(skin, [-0.405, 0.055, 0.053], [-0.34, 0.06, 0.061], [-0.17, 0.082, 0.086], [-0.05, 0.087, 0.094])
  thigh.ball(skin, 0, -0.399, 0, 0.055, 0.055, 0.054)
  thigh.form(blue, [-0.137, 0.097, 0.106], [-0.045, 0.11, 0.123], [0.039, 0.092, 0.106])
  thigh.form(side > 0 ? ivory : yellow, [-0.151, 0.098, 0.108], [-0.13, 0.101, 0.109])
  if (side > 0) {
    thigh.form(navy, [-0.228, 0.081, 0.084], [-0.199, 0.084, 0.087])
    thigh.form(cyan, [-0.215, 0.084, 0.087], [-0.209, 0.085, 0.089])
    thigh.box(navy, 0.076, -0.212, 0, 0.035, 0.062, 0.083)
    for (const offset of [-0.012, 0.012]) thigh.box(cyan, 0.094, -0.212, offset, 0.005, 0.027, 0.013)
  }
  for (const mark of [0, 0.019]) thigh.box(mark ? cyan : ivory, side * 0.058, -0.062 + mark, 0.102, 0.04, 0.008, 0.009, side * 0.6)
  thigh.finish()
  const shin = new Part(thigh, 0, -0.398)
  shin.form(skin, [-0.346, 0.039, 0.04], [-0.225, 0.053, 0.055], [-0.126, 0.064, 0.066, 0, -0.012], [0, 0.052, 0.052])
  shin.form(navy, [-0.378, 0.053, 0.054], [-0.255, 0.052, 0.058])
  shin.form(orange, [-0.28, 0.054, 0.059], [-0.256, 0.053, 0.059])
  shin.finish()
  const shoe = new Part(shin, 0, -0.344)
  shoe.form(blue, [-0.09, 0.069, 0.12, 0, 0.048], [-0.048, 0.067, 0.117, 0, 0.043], [0.016, 0.058, 0.072], [0.046, 0.049, 0.06])
  shoe.form(ivory, [-0.108, 0.001, 0.001], [-0.108, 0.067, 0.122, 0, 0.05], [-0.092, 0.073, 0.135, 0, 0.05], [-0.074, 0.071, 0.126, 0, 0.046])
  shoe.ball(orange, 0, -0.056, 0.112, 0.064, 0.035, 0.066)
  shoe.box(yellow, 0, -0.021, -0.071, 0.068, 0.056, 0.02)
  for (let lace = 0; lace < 3; lace++) shoe.box(ivory, 0, -0.01 - lace * 0.01, 0.073 + lace * 0.02, 0.071, 0.008, 0.012)
  shoe.finish()
  const arm = new Part(body, side * 0.185, 0.347)
  arm.ball(ivory, 0, -0.032, 0, 0.086, 0.096, 0.094)
  arm.form(ivory, [-0.103, 0.078, 0.081], [-0.034, 0.082, 0.088])
  arm.form(navy, [-0.118, 0.078, 0.08], [-0.095, 0.08, 0.084])
  arm.form(side < 0 ? blue : orange, [-0.264, 0.06, 0.065], [-0.117, 0.072, 0.076])
  arm.form(yellow, [-0.14, 0.073, 0.077], [-0.124, 0.074, 0.078])
  arm.finish()
  const sleeve = new Part(arm, 0, -0.256)
  sleeve.ball(side < 0 ? blue : orange, 0, 0, 0, 0.062, 0.062, 0.063)
  sleeve.form(blue, [-0.21, 0.043, 0.047], [-0.153, 0.073, 0.075], [-0.09, 0.075, 0.074], [0, 0.058, 0.064])
  sleeve.form(orange, [-0.127, 0.075, 0.077], [-0.111, 0.077, 0.078])
  sleeve.form(navy, [-0.256, 0.048, 0.05], [-0.19, 0.059, 0.064])
  sleeve.form(orange, [-0.262, 0.051, 0.054], [-0.245, 0.052, 0.055])
  sleeve.box(cyan, 0, -0.219, 0.058, 0.017, 0.042, 0.008)
  sleeve.box(cyan, side * 0.053, -0.222, 0, 0.009, 0.046, 0.025)
  sleeve.ball(navy, 0, -0.303, 0, 0.043, 0.074, 0.048)
  sleeve.ball(blue, 0, -0.287, 0.042, 0.023, 0.044, 0.022, side * 0.3)
  for (let finger = 0; finger < 4; finger++) sleeve.ball(blue, 0, -0.344, (finger - 1.5) * 0.019, 0.019, 0.041 - Math.abs(1 - finger) * 0.005, 0.011)
  sleeve.finish()
  return { thigh, shin, shoe, arm, sleeve, side }
}

function jetpack(body: Part) {
  body.ball(navy, 0, 0.249, -0.114, 0.155, 0.135, 0.079)
  body.ball(orange, 0, 0.26, -0.153, 0.138, 0.125, 0.07)
  body.ball(navy, 0, 0.268, -0.206, 0.094, 0.076, 0.022)
  for (const side of [-1, 1]) {
    body.box(cyan, side * 0.029, 0.266, -0.229, 0.024, 0.058, 0.009, -0.45)
    body.ball(ivory, side * 0.123, 0.336, -0.112, 0.035, 0.078, 0.031, -side * 0.42)
  }
  const plumes: THREE.BufferGeometry[] = []
  body.form(navy, [0.083, 0.085, 0.055, 0, -0.186], [0.347, 0.082, 0.055, 0, -0.173])
  for (let slot = 0; slot < 4; slot++) body.box(cyan, 0, 0.134 + slot * 0.031, -0.242, 0.074, 0.014, 0.009)
  for (const side of [-1, 1]) {
    const east = side * 0.192
    body.ball(orange, east, 0.293, -0.148, 0.062, 0.112, 0.063)
    for (const [base, top, radius, color] of [[0.09, 0.153, 0.071, navy], [0.113, 0.134, 0.073, cyan],
      [0.15, 0.295, 0.064, ivory], [0.237, 0.279, 0.067, blue], [0.293, 0.323, 0.065, navy]] as const) {
      body.form(color, [base, radius, radius, east, -0.15], [top, radius, radius, east, -0.15])
    }
    body.form('#5f7691', [0.052, 0.087, 0.087, east, -0.15], [0.092, 0.066, 0.066, east, -0.15])
    body.form(cyan, [0.047, 0.084, 0.084, east, -0.15], [0.057, 0.087, 0.087, east, -0.15])
    for (let fin = 0; fin < 10; fin++) {
      const angle = fin * Math.PI / 5
      body.box('#b3c4d5', east + Math.sin(angle) * 0.074, 0.079, -0.15 + Math.cos(angle) * 0.074, 0.012, 0.032, 0.012)
    }
    for (const [width, length, intensity] of [[0.066, 1.65, 1], [0.116, 2.14, 0.33], [0.16, 2.35, 0.094]]) {
      const geometry = new THREE.CylinderGeometry(width, 0.006, length, 14, 5, true)
      const colors: number[] = []
      for (let index = 0; index < geometry.attributes.position.count; index++) {
        const weight = geometry.attributes.uv.getY(index)
        colors.push(weight ** 8 * intensity ** 3 * 0.41, intensity * weight * 0.72, intensity * Math.sqrt(weight))
      }
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
      plumes.push(geometry.translate(0, -length * 0.5, 0).rotateZ(side * 0.12).translate(east, 0, -0.15))
    }
  }
  const flames = new THREE.Mesh(mergeGeometries(plumes), new THREE.MeshBasicMaterial({ vertexColors: true,
    transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }))
  flames.position.y = 0.054
  body.add(flames)
  return flames
}

export function hero() {
  const root = new THREE.Group()
  const body = new Part(root, 0, 0.884)
  body.ball(blue, 0, -0.004, 0, 0.191, 0.136, 0.123)
  body.form(navy, [0.061, 0.169, 0.117], [0.159, 0.133, 0.101], [0.25, 0.149, 0.111])
  body.form('#191d38', [0.048, 0.182, 0.12], [0.092, 0.17, 0.115])
  body.box(ivory, 0, 0.071, 0.121, 0.075, 0.043, 0.012)
  body.box(yellow, 0, 0.071, 0.13, 0.049, 0.024, 0.008)
  for (const side of [-1, 1]) {
    body.box(ivory, side * 0.099, 0.071, 0.098, 0.014, 0.049, 0.014, side * 0.15)
    body.form(ivory, [0.262, 0.002, 0.002, side * 0.152, 0.084], [0.358, 0.066, 0.045, side * 0.128, 0.079], [0.41, 0.035, 0.052, side * 0.082, 0.034])
    body.box(blue, side * 0.132, 0.352, 0.119, 0.014, 0.084, 0.008, side * 0.51)
    body.box(yellow, side * 0.046, 0.355, 0.128, 0.006, 0.093, 0.008, side * 0.14)
    body.ball(orange, side * 0.052, 0.308, 0.139, 0.009, 0.018, 0.009)
  }
  body.form(orange, [0.16, 0.145, 0.112], [0.222, 0.161, 0.13], [0.3, 0.183, 0.146], [0.369, 0.182, 0.113], [0.42, 0.079, 0.08])
  body.form(ivory, [0.357, 0.191, 0.121], [0.394, 0.177, 0.115], [0.428, 0.077, 0.078])
  body.form(skin, [0.39, 0.063, 0.062], [0.536, 0.059, 0.068])
  body.form(orange, [0.386, 0.09, 0.097], [0.457, 0.098, 0.093])
  body.form(ivory, [0.45, 0.099, 0.095], [0.465, 0.1, 0.096])
  body.box('#afc1dc', 0, 0.228, 0.138, 0.005, 0.117, 0.009)
  body.ball(yellow, 0, 0.365, 0.134, 0.012, 0.017, 0.014)
  body.form(navy, [0.16, 0.014, 0.009, 0, 0.112], [0.3, 0.014, 0.01, 0, 0.146], [0.41, 0.019, 0.012, 0, 0.098])
  const flames = jetpack(body)
  body.finish()
  const { head, tail } = makeHead(body)
  const joints = [-1, 1].map(side => limbs(body, side))
  let phase = 0
  return {
    root,
    animate(distance: number, time: number, speed: number, airborne: boolean, flying: boolean) {
      const stride = 0.84 + 1.3 * THREE.MathUtils.smoothstep(speed, 0.16, 0.92)
      const stance = 0.42 / stride
      if (!airborne) phase = (phase + distance / stride) % 1
      const weight = Math.min(1, speed * 6)
      const swing = Math.sin(phase * Math.PI * 2 - 1.06) * speed
      const idle = Math.sin(time * 2.5)
      const compression = 0.045 + 0.012 * Math.cos((phase - 0.035) * Math.PI * 4)
      body.position.y = 0.884 - (airborne ? 0 : compression * weight)
      body.rotation.x = flying ? 0.21 : 0.11 * speed
      body.rotation.y = swing * 0.095
      head.rotation.x = -body.rotation.x * 0.7 + idle * 0.024
      head.rotation.y = -body.rotation.y + Math.sin(time * 1.32) * 0.042
      tail.rotation.x = 0.05 + 0.093 * idle + speed * 0.28 + Math.abs(swing) * 0.08
      tail.rotation.z = 0.13 * Math.sin(time * 3.7) + swing * 0.17
      for (const { thigh, shin, shoe, arm, sleeve, side } of joints) {
        thigh.position.y = body.position.y - 0.034
        const cycle = (phase + (side < 0 ? 0.5 : 0)) % 1
        const recovery = Math.max(0, (cycle - stance) / (1 - stance))
        const forward = (cycle < stance ? 0.21 - cycle * stride : -0.21 * Math.cos(recovery * Math.PI)) * weight
        const rise = Math.sin(recovery * Math.PI) ** 2 * (0.09 + 0.185 * speed) * weight
        const down = thigh.position.y - 0.108 - rise
        const knee = Math.acos(THREE.MathUtils.clamp((forward ** 2 + down ** 2 - 0.398 ** 2 - 0.344 ** 2) / (2 * 0.398 * 0.344), -1, 1))
        thigh.rotation.x = airborne ? -0.34 + side * 0.27 : -Math.atan2(forward, down) - Math.atan2(0.344 * Math.sin(knee), 0.398 + 0.344 * Math.cos(knee))
        shin.rotation.x = airborne ? 0.66 - side * 0.25 : knee
        shoe.rotation.x = -thigh.rotation.x - shin.rotation.x + (airborne ? 0.095 : rise * 1.2)
        arm.rotation.z = side * (airborne ? 0.23 : 0.186 + idle * 0.024)
        arm.rotation.x = airborne ? 0.31 : -side * swing * 0.49 + speed * 0.47
        sleeve.rotation.x = -0.12 - speed * 0.67
      }
      flames.visible = flying
      flames.scale.y = 0.97 + Math.sin(time * 36) * 0.1
    },
  }
}
