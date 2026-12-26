import * as THREE from 'three'
import { Batch, halo, paint } from './batch'
import { bottle } from './retail'

const steel = '#344053'
const black = '#1c2431'
const gold = '#ffbf16'
const white = '#f4f6e8'
export const shade = new THREE.MeshBasicMaterial({
  transparent: true, depthWrite: false,
  map: paint(128, 128, ctx => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#101932ca')
    gradient.addColorStop(0.6, '#10193285')
    gradient.addColorStop(1, '#10193200')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 128)
  }),
})

const windscreen = new THREE.MeshBasicMaterial({ map: paint(512, 192, ctx => {
  const reflection = ctx.createLinearGradient(0, 0, 62, 192)
  reflection.addColorStop(0, '#4d79a4')
  reflection.addColorStop(0.61, '#2a415b')
  reflection.addColorStop(1, '#1b283f')
  ctx.fillStyle = reflection
  ctx.fillRect(0, 0, 512, 192)
  ctx.fillStyle = '#17203bb3'
  for (const left of [68, 332]) {
    ctx.beginPath()
    ctx.roundRect(left, 84, 112, 120, 25)
    ctx.fill()
  }
  ctx.fillStyle = '#9bdaff23'
  ctx.transform(1, 0, -0.61, 1, 0, 0)
  for (const left of [45, 122, 371]) ctx.fillRect(left, 0, left === 122 ? 18 : 66, 192)
}) })

const plate = new THREE.MeshBasicMaterial({ map: paint(256, 96, ctx => {
  ctx.fillStyle = '#ffffed'
  ctx.fillRect(0, 0, 256, 96)
  ctx.fillStyle = '#125443'
  ctx.font = 'bold 29px sans-serif'
  ctx.fillText('晴海  503', 55, 32)
  ctx.font = 'bold 59px monospace'
  ctx.fillText(' 21-06', 11, 86)
}) })

export function hatchback(batch: Batch, detail: Batch, east: number, south: number, color: string, angle = east > 0 ? 0 : Math.PI) {
  batch.local(east, south, angle, () => {
    batch.block(0, 0, 1.96, 4.12, 1.553, -0.09)
    batch.panel(shade, 0, -0.06, 0, 3.4, 6.4, 0, undefined, -Math.PI / 2)
    batch.add('chassis', color, 0, 0, 0, 1, 1, 1)
    batch.add('cabin', '#314c6b', 0, 0, 0, 1, 1, 1)
    batch.add('ball', white, 0, 1.449, -0.46, 0.862, 0.102, 1.23)
    batch.box(white, 0, 1.448, -1.53, 1.56, 0.065, 0.29, -0.13)
    batch.box(black, 0, 0.395, 1.986, 1.19, 0.214, 0.054, -0.11)
    batch.box(steel, 0, 0.284, -1.974, 1.51, 0.108, 0.055)
    batch.panel(windscreen, 0, 1.16, -1.75, 1.435, 0.494, Math.PI, undefined, -0.464)
    batch.panel(windscreen, 0, 1.173, 0.958, 1.461, 0.67, 0, undefined, -0.881)
    batch.box('#f04739', 0, 1.401, -1.66, 0.61, 0.034, 0.045)
    batch.box('#283444', 0, 0.713, -1.99, 1.32, 0.088, 0.039)
    batch.box('#ccd4dc', 0, 0.754, -2.014, 1.23, 0.024, 0.024)
    batch.box(black, 0, 0.471, -2, 0.52, 0.213, 0.033)
    batch.add('ball', '#ebf1f3', 0, 0.742, -2.044, 0.081, 0.063, 0.021)
    for (const side of [-1, 1]) {
      batch.panel(plate, 0, 0.47, 2.021 * side, 0.42, 0.155, side === 1 ? 0 : Math.PI)
      batch.box(black, side * 0.814, 1.179, -0.356, 0.047, 0.572, 0.116, -0.096)
      batch.box(white, side * 0.816, 1.163, 0.85, 0.054, 0.07, 0.867, 0.678)
      batch.box(color, side * 0.81, 1.15, -1.665, 0.087, 0.13, 0.665, -1.1)
      batch.box('#b2d8e6', side * 0.819, 1.05, 0.12, 0.012, 0.024, 0.56, -0.3)
      batch.rod(black, [side * 0.774, 0.952, 0.881], [side * 0.974, 1.018, 0.843], 0.044)
      batch.add('ball', color, side * 0.956, 1.016, 0.843, 0.148, 0.075, 0.112)
      batch.add('ball', '#b6d6ea', side * 0.967, 1.02, 0.784, 0.117, 0.061, 0.069)
      batch.add('glow', '#fff9df', side * 0.64, 0.611, 1.946, 0.322, 0.115, 0.042)
      batch.add('lens', '#c5f8ff', side * 0.64, 0.617, 1.953, 0.204, 0.096, 0.073)
      batch.add('ball', '#961a36', side * 0.711, 0.692, -1.964, 0.15, 0.166, 0.061)
      batch.add('ball', '#ff374d', side * 0.711, 0.724, -2.004, 0.108, 0.092, 0.044)
      batch.box('#ffcf95', side * 0.711, 0.617, -2.024, 0.167, 0.039, 0.026)
      batch.panel(halo, side * 0.635, 0.61, 2.037, 1.45, 0.92, 0)
      for (const wheel of [-1, 1]) {
        batch.add('tire', black, side * 0.838, 0.265, wheel * 1.237, 0.35, 0.21, 0.35, new THREE.Euler(0, 0, Math.PI / 2))
        batch.add('arch', black, side * 0.904, 0.265, wheel * 1.237, 0.375, 0.375, 0.375, new THREE.Euler(0, Math.PI / 2, 0))
      }
    }
  })
  detail.local(east, south, angle, () => {
    detail.rod(black, [-0.48, 1.04, -1.828], [0.2, 0.976, -1.859], 0.018)
    for (const side of [-1, 1]) {
      detail.rod(black, [side * 0.72, 0.967, 1.202], [side * 0.12, 1.017, 1.156], 0.014)
      detail.box(steel, side * 0.89, 0.938, -0.346, 0.022, 0.02, 2.743)
      for (const wheel of [-1, 1]) {
        detail.box(white, side * 0.899, 0.762, wheel * 0.57 - 0.22, 0.025, 0.038, 0.186)
        const along = wheel * 1.237
        detail.add('tire', '#647488', side * 0.944, 0.265, along, 0.207, 0.012, 0.207, new THREE.Euler(0, 0, Math.PI / 2))
        detail.add('ring', '#cdd5de', side * 0.951, 0.265, along, 0.227, 0.227, 0.227, new THREE.Euler(0, Math.PI / 2, 0))
        for (let spoke = 0; spoke < 5; spoke++) {
          detail.add('box', '#acbbc4', side * 0.958, 0.265, along, 0.029, 0.035, 0.453, new THREE.Euler(spoke * Math.PI / 5, 0, 0))
        }
        detail.add('tire', steel, side * 0.976, 0.265, along, 0.067, 0.035, 0.067, new THREE.Euler(0, 0, Math.PI / 2))
      }
    }
  })
}

function vending(city: Batch, detail: Batch) {
  const label = new THREE.MeshBasicMaterial({ map: paint(512, 96, ctx => {
    ctx.fillStyle = '#d93742'
    ctx.fillRect(0, 0, 512, 96)
    ctx.fillStyle = white
    ctx.font = 'italic 900 68px sans-serif'
    ctx.fillText('Soda!', 17, 74)
    ctx.font = 'bold 51px sans-serif'
    ctx.fillText('晴海汽水', 261, 70)
  }) })
  function machine(east: number, south: number, angle: number) {
    const red = '#d43145'
    city.local(east, south, angle, () => {
      city.box(steel, 0, 0.073, 0, 1.25, 0.146, 0.916)
      city.box(red, 0, 1.096, -0.139, 1.193, 1.993, 0.589)
      city.box('#cedfe6', 0, 1.338, 0.16, 1.061, 1.152, 0.038)
      for (const side of [-1, 1]) city.box(red, side * 0.565, 1.11, 0.29, 0.084, 1.959, 0.283)
      city.box(red, 0, 1.974, 0.294, 1.127, 0.235, 0.28)
      city.panel(label, 0, 1.97, 0.44, 1.073, 0.205, 0)
      city.add('glass', '#91e6ff', 0, 1.346, 0.423, 1.059, 1.022, 0.027)
      city.box(red, 0, 0.684, 0.281, 1.112, 0.314, 0.302)
      city.box(red, 0, 0.222, 0.28, 1.112, 0.158, 0.303)
      city.box(black, 0, 0.416, 0.17, 0.95, 0.25, 0.032)
      city.box(steel, 0, 0.314, 0.317, 0.97, 0.047, 0.275)
      city.box(black, 0.266, 0.66, 0.44, 0.43, 0.177, 0.053)
      city.box(gold, 0.285, 0.669, 0.478, 0.198, 0.041, 0.021)
      city.panel(shade, 0, 0.017, 0, 1.8, 1.54, 0, undefined, -Math.PI / 2)
      for (const side of [-1, 1]) city.box(red, side * 0.469, 0.409, 0.305, 0.151, 0.241, 0.248)
      for (let row = 0; row < 3; row++) city.box(steel, 0, 0.877 + row * 0.328, 0.303, 1.055, 0.061, 0.247)
    })
    detail.local(east, south, angle, () => {
      for (let row = 0; row < 3; row++) for (let item = -3; item <= 3; item++) {
        const base = 0.907 + row * 0.328
        bottle(detail, item * 0.141, base, 0.307, ['#1983c6', '#ff8314', '#e33737', '#0aaf95'][(item + 3 + row) % 4])
        detail.add('glow', '#56ebff', item * 0.141, base - 0.025, 0.441, 0.074, 0.022, 0.032)
      }
    })
  }
  for (const side of [-1, 1]) {
    for (const center of [41, 77, 95]) for (const south of [-15.6, 0.4, 34.8]) machine(side * center, south, 0)
    for (const south of [25.4, -23, 45]) machine(side * 10.53, south, -side * Math.PI / 2)
  }
}

function bicycle(batch: Batch, east: number, south: number, color: string) {
  batch.block(east, south, 0.489, 1.81, 1.16)
  const tube = (up: number, start: number, endUp: number, end: number, shade = color) =>
    batch.rod(shade, [east, up, south + start], [east, endUp, south + end], 0.022)
  for (const side of [-1, 1]) {
    batch.add('ring', black, east, 0.34, south + side * 0.55, 0.325, 0.325, 0.325, new THREE.Euler(0, Math.PI / 2, 0))
    for (let spoke = 0; spoke < 5; spoke++) {
      const rise = Math.sin(spoke * 0.628) * 0.31
      const run = Math.cos(spoke * 0.628) * 0.31
      batch.rod('#b1bac3', [east, 0.34 + rise, south + side * 0.55 + run], [east, 0.34 - rise, south + side * 0.55 - run], 0.005)
    }
    tube(0.34, side * 0.55, 0.83, side > 0 ? 0.38 : -0.15)
  }
  tube(0.34, -0.55, 0.29, 0)
  tube(0.29, 0, 0.95, -0.17)
  tube(0.29, 0, 0.83, 0.38)
  tube(0.8, -0.11, 0.83, 0.38)
  tube(0.83, 0.38, 1.04, 0.33, black)
  batch.box(black, east, 0.95, south - 0.17, 0.17, 0.065, 0.27)
  batch.box(black, east, 1.05, south + 0.33, 0.46, 0.04, 0.05)
  batch.add('ring', steel, east + 0.042, 0.29, south, 0.099, 0.099, 0.12, new THREE.Euler(0, Math.PI / 2, 0))
  for (const side of [-1, 1]) batch.box(steel, east + side * 0.097, 0.29, south + side * 0.089, 0.13, 0.044, 0.075)
}

function shelter(batch: Batch, side: number, south: number) {
  const east = side * 6.16
  batch.block(east, south, 1.46, 4.75, 2.73)
  for (const end of [-2.23, 2.23]) batch.pole(steel, east, 1.34, south + end, 0.077, 2.68)
  batch.add('glass', '#4ebbbc', east + side * 0.35, 1.25, south, 0.08, 2.3, 4.54)
  for (const bar of [-2.26, 0, 2.26]) batch.box(steel, east + side * 0.35, 1.29, south + bar, 0.089, 2.58, 0.079)
  batch.add('glow', '#fff3ce', east, 2.46, south, 0.22, 0.074, 3.88)
  batch.box(steel, east, 2.57, south, 1.93, 0.18, 5.15)
  batch.box('#13c1af', east, 2.68, south, 1.98, 0.08, 5.21)
  batch.box('#bd7441', east - side * 0.19, 0.49, south, 0.54, 0.115, 4.2)
  for (const offset of [-1.85, 1.85]) batch.box(steel, east, 0.24, south + offset, 0.38, 0.48, 0.1)
  batch.pole('#008c96', east, 1.3, south + 2.98, 0.07, 2.6)
  batch.box('#048492', east, 1.76, south + 3, 0.13, 1.9, 0.89)
  const map = paint(256, 512, ctx => {
    ctx.fillStyle = white
    ctx.fillRect(0, 0, 256, 512)
    ctx.fillStyle = '#047e80'
    ctx.fillRect(0, 0, 256, 124)
    ctx.fillStyle = white
    ctx.font = 'bold 48px sans-serif'
    ctx.fillText('晴海街', 48, 62)
    ctx.font = 'bold 25px sans-serif'
    ctx.fillText('HARUMI ST.', 51, 104)
    for (let line = 0; line < 5; line++) {
      ctx.fillStyle = line % 2 ? '#085f73' : '#fe8140'
      ctx.fillText(`0${line + 1}   海滨公园`, 26, 183 + line * 68)
      ctx.fillRect(12, 197 + line * 68, 224, 2)
    }
  })
  const board = new THREE.MeshBasicMaterial({ map })
  for (const face of [-1, 1]) batch.panel(board, east + face * 0.071, 1.76, south + 3, 0.85, 1.8, face * Math.PI / 2)
}

export function props(batch: Batch, detail: Batch) {
  vending(batch, detail)
  const metro = new THREE.MeshBasicMaterial({ map: paint(256, 256, ctx => {
    ctx.clearRect(0, 0, 256, 256)
    ctx.strokeStyle = '#91f6dd'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.arc(128, 128, 116, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#dcfff9'
    ctx.font = '900 166px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('M', 128, 187)
    ctx.fillRect(61, 199, 134, 8)
  }), alphaTest: 0.3 })
  const warning = new THREE.MeshBasicMaterial({ map: paint(192, 224, ctx => {
    ctx.fillStyle = gold
    ctx.fillRect(0, 0, 192, 224)
    ctx.fillStyle = black
    ctx.strokeStyle = black
    ctx.lineWidth = 8
    ctx.stroke(new Path2D('M96 16L177 153H15Z'))
    ctx.fill(new Path2D('M98 48L67 104H92L85 145L125 84H99L118 48Z'))
    ctx.font = 'bold 34px sans-serif'
    ctx.fillText('当心触电', 26, 201)
  }) })
  hatchback(batch, detail, -3.63, 26.54, '#95d629')
  hatchback(batch, detail, 3.64, 16.4, '#10c2ae')
  hatchback(batch, detail, -3.63, 3.4, '#ff5743')
  hatchback(batch, detail, 3.6, -22, '#f9b744')
  hatchback(batch, detail, -3.65, -43, '#3289e0')
  hatchback(batch, detail, 3.65, 42, '#ff6983')
  shelter(batch, 1, 24.6)
  shelter(batch, -1, -17.5)
  for (const side of [-1, 1]) {
    for (const south of [19.9, -29.8]) {
      const east = side * 9.195
      batch.box(steel, side * 10.31, 4.02, south, 2.405, 0.087, 0.104)
      batch.rod(steel, [side * 10.991, 4.02, south], [side * 9.336, 3.65, south], 0.047)
      batch.add('tire', '#16425a', east, 3.463, south, 0.609, 0.231, 0.609, new THREE.Euler(Math.PI / 2, 0, 0))
      batch.add('ring', '#14cbb7', east, 3.463, south, 0.599, 0.599, 1.46)
      for (const face of [-1, 1]) batch.panel(metro, east, 3.463, south + face * 0.122, 1.16, 1.16, face > 0 ? 0 : Math.PI)
    }
    for (const south of [18, -27, 41]) for (let bike = 0; bike < 3; bike++) {
      bicycle(detail, side * (9.5 + bike * 0.59), south + bike * 0.18, bike % 2 ? '#e06846' : '#138b88')
    }
    for (const south of [30.9, -1, -39]) {
      const east = side * 10.1
      batch.block(east, south, 1, 2.2, 1.96)
      batch.box(steel, east, 0.16, south, 1.04, 0.32, 2.15)
      batch.box('#9ca9b7', east, 1.03, south, 0.91, 1.53, 2.03)
      batch.box('#c2c9d0', east, 1.82, south, 1, 0.11, 2.14)
      batch.box('#728193', east, 1.89, south, 1.06, 0.054, 2.21)
      batch.box('#a5a8aa', east, 0.071, south, 1.21, 0.142, 2.43)
      for (const pipe of [-0.28, 0.08, 0.32]) {
        const across = east + pipe
        detail.pole(steel, across, 0.54, south + 1.22, 0.046, 0.91)
        detail.rod(steel, [across, 0.96, south + 1.22], [across, 1.08, south + 0.99], 0.046)
        detail.pole('#899cad', across, 0.55, south + 1.22, 0.069, 0.12)
      }
      detail.add('ring', '#de4136', east + 0.08, 0.59, south + 1.312, 0.131, 0.131, 0.13)
      detail.box('#d64835', east + 0.08, 0.59, south + 1.312, 0.25, 0.023, 0.029)
      batch.panel(shade, east, 0.013, south, 2.05, 3.75, 0, undefined, -Math.PI / 2)
      for (const offset of [-0.51, 0.51]) {
        batch.box('#bdc6ca', east - side * 0.47, 1.07, south + offset, 0.048, 1.39, 0.95)
        batch.panel(warning, east - side * 0.5, 1.29, south + offset, 0.28, 0.32, -side * Math.PI / 2)
        batch.box(steel, east - side * 0.51, 0.98, south + offset + 0.33, 0.05, 0.19, 0.047)
        batch.box('#f4f3e1', east - side * 0.5, 1.61, south + offset, 0.024, 0.096, 0.48)
        detail.box('#f0b858', east - side * 0.54, 1.12, south + offset + 0.33, 0.065, 0.061, 0.057)
        for (const top of [0.47, 1.7]) for (let slit = 0; slit < 4; slit++) {
          const up = top + slit * 0.042
          detail.box(steel, east - side * 0.5, up, south + offset, 0.035, 0.031, 0.69)
          detail.add('box', '#95a4b8', east - side * 0.519, up + 0.013, south + offset, 0.056, 0.015, 0.71, new THREE.Euler(0, 0, side * 0.39))
        }
      }
      for (const offset of [-1.32, 1.32]) {
        const post = east - side * 0.45
        batch.pole(black, post, 0.065, south + offset, 0.155, 0.13)
        batch.add('stripe', '#ffffff', post, 0.47, south + offset, 0.096, 0.89, 0.096)
        batch.add('ball', gold, post, 0.915, south + offset, 0.097, 0.034, 0.097)
      }
    }
    const east = side * 5.64
    const poles = [46, 28, 7, -14, -32, -50]
    for (const south of poles) {
      batch.block(east, south, 0.3, 0.3, 8)
      batch.pole('#808694', east, 4, south, 0.112, 8)
      batch.add('stripe', '#ffffff', east, 0.81, south, 0.128, 1.62, 0.128)
      batch.rod(steel, [east, 5.7, south], [east - side * 1.86, 6.25, south], 0.057)
      batch.box(steel, east - side * 2.1, 6.22, south, 1.21, 0.16, 0.37)
      batch.add('glow', '#fff5bf', east - side * 2.1, 6.13, south, 1.14, 0.05, 0.32)
      batch.panel(halo, east - side * 2.1, 6.09, south, 3.7, 3.3, 0)
      batch.box(steel, east, 7.65, south, 1.52, 0.11, 0.12)
      for (const offset of [-0.59, 0, 0.59]) {
        batch.pole(white, east + offset, 7.784, south, 0.064, 0.156)
        detail.pole(steel, east + offset, 7.78, south, 0.086, 0.026)
      }
      const red = '#ed3931'
      batch.pole(black, east, 0.075, south - 0.69, 0.19, 0.15)
      batch.pole(red, east, 0.45, south - 0.69, 0.126, 0.82)
      batch.pole(red, east, 0.78, south - 0.69, 0.16, 0.09)
      batch.add('ball', red, east, 0.84, south - 0.69, 0.137, 0.13, 0.137)
      batch.rod(red, [east - 0.23, 0.57, south - 0.69], [east + 0.23, 0.57, south - 0.69], 0.088)
      batch.block(east, south - 0.69, 0.48, 0.32, 0.97)
    }
    for (const offset of [-0.59, 0, 0.59]) for (let span = 1; span < poles.length; span++) {
      const start = poles[span - 1], length = poles[span] - start
      const point = (ratio: number) => [east + offset, 7.79 - (2.12 + offset) * ratio * (1 - ratio), start + length * ratio]
      for (let segment = 0; segment < 10; segment++) batch.rod(black, point(segment / 10), point((segment + 1) / 10), 0.017)
    }
  }
}
