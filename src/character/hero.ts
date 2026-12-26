import * as THREE from 'three'
import { Part, makeHead, navy, blue, orange, yellow, ivory, cyan, skin } from './model'
import { paint } from '../world/batch'

function limbs(body: Part, side: number) {
  const thigh = new Part(body, side * 0.089, -0.034)
  thigh.form(skin, [-0.405, 0.055, 0.053], [-0.34, 0.06, 0.061], [-0.17, 0.082, 0.086], [-0.05, 0.087, 0.094])
  thigh.ball(skin, 0, -0.399, 0, 0.055, 0.055, 0.054)
  thigh.form(blue, [-0.137, 0.097, 0.106], [-0.045, 0.11, 0.123], [0.039, 0.092, 0.106])
  thigh.form(side > 0 ? ivory : yellow, [-0.151, 0.098, 0.108], [-0.13, 0.101, 0.109])
  if (side > 0) {
    thigh.form(navy, [-0.228, 0.081, 0.084], [-0.199, 0.084, 0.087])
    thigh.box(navy, 0.076, -0.212, 0, 0.035, 0.062, 0.083)
    thigh.box(cyan, 0.094, -0.212, 0, 0.005, 0.027, 0.04)
  }
  thigh.finish()
  const shin = new Part(thigh, 0, -0.398)
  shin.form(skin, [-0.346, 0.039, 0.04], [-0.225, 0.053, 0.055], [-0.126, 0.064, 0.066, 0, -0.012], [0, 0.052, 0.052])
  shin.form(navy, [-0.378, 0.053, 0.054], [-0.255, 0.052, 0.058])
  shin.form(orange, [-0.28, 0.054, 0.059], [-0.256, 0.053, 0.059])
  shin.form(blue, [-0.43, 0.064, 0.126, 0, 0.049], [-0.369, 0.066, 0.107, 0, 0.035], [-0.316, 0.059, 0.073])
  shin.ball(ivory, 0, -0.414, 0.055, 0.07, 0.038, 0.137)
  shin.ball(orange, 0, -0.388, 0.095, 0.063, 0.036, 0.078)
  shin.box(yellow, 0, -0.36, -0.067, 0.068, 0.052, 0.02)
  shin.finish()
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
  sleeve.box(cyan, side * 0.053, -0.222, 0, 0.009, 0.046, 0.025)
  sleeve.ball(navy, 0, -0.303, 0, 0.043, 0.074, 0.048)
  sleeve.ball(blue, 0, -0.287, 0.042, 0.023, 0.044, 0.022, side * 0.3)
  sleeve.finish()
  return { thigh, shin, arm, sleeve, side }
}

function jetpack(body: Part) {
  body.ball(navy, 0, 0.249, -0.114, 0.155, 0.135, 0.079)
  body.ball(orange, 0, 0.26, -0.153, 0.138, 0.125, 0.07)
  body.ball(navy, 0, 0.268, -0.206, 0.094, 0.076, 0.022)
  for (const side of [-1, 1]) {
    body.box(cyan, side * 0.029, 0.266, -0.229, 0.024, 0.058, 0.009, -0.45)
    body.ball(ivory, side * 0.123, 0.336, -0.112, 0.035, 0.078, 0.031, -side * 0.42)
  }
  const flames = new THREE.Group()
  const map = paint(128, 256, ctx => {
    for (let row = 0; row < 256; row++) {
      const radius = 61 * (1 - row / 300)
      const gradient = ctx.createLinearGradient(64 - radius, 0, 64 + radius, 0)
      for (const [stop, fill] of [[0, '#009aff00'], [0.25, '#00eaff99'], [0.45, '#efffff'], [0.55, '#efffff'], [0.75, '#00eaff99'], [1, '#009aff00']] as const) gradient.addColorStop(stop, fill)
      ctx.fillStyle = gradient
      ctx.globalAlpha = 1 - (row / 256) ** 2
      ctx.fillRect(0, row, 128, 1)
    }
  })
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  material.forceSinglePass = true
  for (const side of [-1, 1]) {
    const east = side * 0.161
    body.ball(orange, east, 0.293, -0.148, 0.062, 0.112, 0.063)
    for (const [base, top, radius, color] of [[0.09, 0.153, 0.071, navy], [0.113, 0.134, 0.073, cyan],
      [0.15, 0.295, 0.064, ivory], [0.237, 0.279, 0.067, blue], [0.293, 0.323, 0.065, navy]] as const) {
      body.form(color, [base, radius, radius, east, -0.15], [top, radius, radius, east, -0.15])
    }
    for (const angle of [0, Math.PI * 0.5]) {
      const geometry = new THREE.PlaneGeometry(0.36, 1.78).translate(0, -0.89, 0).rotateY(angle).rotateZ(side * 0.14)
      const flame = new THREE.Mesh(geometry, material)
      flame.position.set(east, 0, -0.15)
      flames.add(flame)
    }
  }
  flames.position.y = 0.108
  body.add(flames)
  return flames
}

export function hero() {
  const root = new THREE.Group()
  const body = new Part(root, 0, 0.895)
  body.ball(blue, 0, -0.004, 0, 0.191, 0.136, 0.123)
  body.form(navy, [0.061, 0.169, 0.117], [0.159, 0.133, 0.101], [0.25, 0.149, 0.111])
  body.form('#191d38', [0.048, 0.182, 0.12], [0.092, 0.17, 0.115])
  body.box(ivory, 0, 0.071, 0.121, 0.075, 0.043, 0.012)
  body.box(yellow, 0, 0.071, 0.13, 0.049, 0.024, 0.008)
  body.form(orange, [0.16, 0.145, 0.112], [0.222, 0.161, 0.13], [0.3, 0.183, 0.146], [0.369, 0.182, 0.113], [0.42, 0.079, 0.08])
  body.form(ivory, [0.357, 0.191, 0.121], [0.394, 0.177, 0.115], [0.428, 0.077, 0.078])
  body.form(skin, [0.39, 0.063, 0.062], [0.536, 0.059, 0.068])
  body.form(yellow, [0.386, 0.09, 0.097], [0.451, 0.086, 0.091])
  body.form(navy, [0.16, 0.014, 0.009, 0, 0.112], [0.3, 0.014, 0.01, 0, 0.146], [0.41, 0.019, 0.012, 0, 0.098])
  const flames = jetpack(body)
  body.finish()
  const { head, tail } = makeHead(body)
  const joints = [-1, 1].map(side => limbs(body, side))
  let phase = 0
  return {
    root,
    animate(dt: number, time: number, speed: number, airborne: boolean, flying: boolean) {
      phase += dt * (6 + speed * 6)
      const swing = Math.sin(phase) * speed
      const idle = Math.sin(time * 2.5)
      body.position.y = 0.895 + (airborne ? 0 : 0.046 * Math.abs(swing)) + 0.005 * idle
      body.rotation.x = flying ? 0.21 : 0.11 * speed
      body.rotation.y = swing * 0.095
      head.rotation.x = -body.rotation.x * 0.7 + idle * 0.024
      head.rotation.y = -body.rotation.y + Math.sin(time * 1.32) * 0.042
      tail.rotation.x = 0.06 + 0.11 * idle + speed * 0.51 + Math.abs(swing) * 0.23
      tail.rotation.z = 0.14 * Math.sin(time * 3.7) + swing * 0.32
      for (const { thigh, shin, arm, sleeve, side } of joints) {
        thigh.rotation.z = side * 0.052
        thigh.rotation.x = airborne ? -0.34 + side * 0.27 : side * swing * 0.83 - speed * 0.13
        shin.rotation.x = airborne ? 0.66 - side * 0.25 : 0.06 + Math.max(0, Math.cos(phase) * side) * speed * 1.13
        arm.rotation.z = side * (airborne ? 0.49 : 0.236 + idle * 0.024)
        arm.rotation.x = airborne ? 0.31 : -side * swing * 0.85 + speed * 0.27
        sleeve.rotation.x = -0.16 - speed * 0.95
      }
      flames.visible = flying
      flames.scale.y = 0.97 + Math.sin(time * 36) * 0.1
    },
  }
}
