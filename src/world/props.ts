import * as THREE from 'three'
import { Batch, paint } from './batch'

const steel = '#344053'
const black = '#1c2431'
const gold = '#ffbf16'
const white = '#f4f6e8'
const shade = new THREE.MeshBasicMaterial({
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

function hatchback(batch: Batch, east: number, south: number, paint: string) {
  const direction = Math.sign(east)
  const shell = (shade: string, up: number, offset: number, width: number, height: number, depth: number, slope = 0) =>
    batch.box(shade, east, up, south + direction * offset, width, height, depth, slope * direction)
  batch.block(east, south, 1.8, 3.94, 1.48)
  batch.panel(shade, east, -0.061, south, 2.9, 5.9, 0, undefined, -Math.PI / 2)
  shell(black, 0.28, 0, 1.74, 0.28, 3.87)
  shell(paint, 0.57, 0, 1.79, 0.57, 3.91)
  shell(paint, 0.87, 1.4, 1.76, 0.12, 1.05, 0.09)
  shell('#274562', 1.1, -0.32, 1.64, 0.56, 2.65)
  shell('#456686', 1.12, 1.06, 1.63, 0.081, 0.89, 0.68)
  shell('#233951', 1.1, -1.68, 1.65, 0.09, 0.7, -1.1)
  shell(white, 1.43, -0.43, 1.73, 0.11, 2.49)
  shell(black, 0.46, 1.97, 0.95, 0.27, 0.039)
  shell(steel, 0.29, -1.98, 1.68, 0.112, 0.085)
  shell('#e32424', 1.35, -1.69, 0.62, 0.052, 0.058)
  shell(white, 0.82, -1.964, 0.14, 0.056, 0.029)
  for (const side of [-1, 1]) {
    shell('#f9ebcb', 0.48, side * 2, 0.41, 0.15, 0.028)
    const edge = east + side * 0.84
    batch.box(black, edge, 0.895, south, 0.047, 0.034, 2.92)
    batch.box('#91adc3', edge, 1.133, south + 0.24, 0.027, 0.52, 0.095, -0.44)
    batch.box(white, edge, 1.11, south + direction * 1.07, 0.07, 0.09, 0.92, direction * 0.72)
    batch.box(paint, edge, 1.12, south - direction * 1.63, 0.1, 0.24, 0.74, -direction * 1.09)
    batch.box(black, edge, 1.12, south - direction * 0.24, 0.048, 0.59, 0.11)
    batch.box(paint, east + side * 0.99, 0.96, south + direction * 0.95, 0.22, 0.143, 0.27)
    for (const wheel of [-1, 1]) {
      batch.box(wheel > 0 ? '#ffffde' : '#ff3828', east + side * 0.66, 0.68, south + wheel * direction * 1.97, 0.34, 0.19, 0.07)
      batch.box(white, east + side * 0.9, 0.74, south + wheel * 0.58, 0.025, 0.045, 0.21)
      for (const [radius, distance, color] of [[0.35, 0.844, black], [0.224, 0.864, '#c4ced4'], [0.12, 0.87, steel]] as const) {
        batch.add('post', color, east + side * distance, 0.269, south + wheel * 1.24, radius, 0.21, radius, new THREE.Euler(0, 0, Math.PI / 2))
      }
    }
  }
}

function vending(batch: Batch) {
  const label = paint(256, 512, ctx => {
    ctx.fillStyle = '#eb3b39'
    ctx.fillRect(0, 0, 256, 512)
    ctx.fillStyle = '#fff9de'
    ctx.font = 'italic 900 55px sans-serif'
    ctx.fillText('Soda!', 34, 67)
    ctx.font = 'bold 22px sans-serif'
    ctx.fillText('晴 海 汽 水', 68, 103)
    ctx.fillStyle = '#edfaff'
    ctx.fillRect(12, 127, 232, 236)
    for (let row = 0; row < 3; row++) {
      for (let bottle = 0; bottle < 7; bottle++) {
        const left = 26 + bottle * 31, top = 140 + row * 76
        ctx.fillStyle = ['#1881c6', '#ff7c19', '#e33737', '#0aaf95'][(bottle + row) % 4]
        ctx.fillRect(left, top + 9, 18, 34)
        ctx.fillRect(left + 5, top, 9, 15)
        ctx.fillStyle = '#fff5bc'
        ctx.fillRect(left + 2, top + 19, 13, 12)
        ctx.fillStyle = '#294769'
        ctx.fillRect(left - 6, top + 43, 31, 10)
        ctx.fillStyle = '#20ebfb'
        ctx.fillRect(left + 2, top + 46, 14, 4)
      }
    }
    ctx.fillStyle = '#1a253a'
    ctx.fillRect(32, 425, 190, 48)
    ctx.fillRect(133, 373, 98, 36)
    ctx.fillStyle = '#ffde65'
    ctx.fillRect(187, 385, 36, 9)
  })
  const cover = new THREE.MeshBasicMaterial({ map: label })
  for (const side of [-1, 1]) {
    for (const south of [25.4, -23, 45]) {
      const east = side * 10.53
      batch.block(east, south, 0.83, 1.16, 2.09)
      batch.box('#cf3537', east, 1.06, south, 0.83, 2.05, 1.16)
      batch.box(steel, east, 0.078, south, 0.9, 0.154, 1.21)
      batch.panel(cover, east - side * 0.422, 1.12, south, 1.13, 1.91, -side * Math.PI / 2)
      batch.panel(cover, east, 1.12, south + 0.59, 0.79, 1.91, 0)
      batch.panel(shade, east, 0.014, south, 1.69, 1.98, 0, undefined, -Math.PI / 2)
    }
  }
}

function bicycle(batch: Batch, east: number, south: number, color: string) {
  batch.block(east, south, 0.44, 1.75, 1.16)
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
}

function shelter(batch: Batch, side: number, south: number) {
  const east = side * 6.16
  batch.block(east, south, 1.46, 4.75, 2.73)
  for (const end of [-2.23, 2.23]) batch.pole(steel, east, 1.34, south + end, 0.077, 2.68)
  batch.box('#558499', east + side * 0.35, 1.25, south, 0.08, 2.3, 4.54)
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

export function props(batch: Batch) {
  vending(batch)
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
  hatchback(batch, -3.63, 23, '#9bd422')
  hatchback(batch, 3.64, 16.4, '#10c2ae')
  hatchback(batch, -3.63, -0.6, '#ff5743')
  hatchback(batch, 3.6, -22, '#f9b744')
  hatchback(batch, -3.65, -43, '#3289e0')
  hatchback(batch, 3.65, 42, '#ff6983')
  shelter(batch, 1, 24.6)
  shelter(batch, -1, -17.5)
  for (const side of [-1, 1]) {
    for (const south of [18, 20, -27, 41]) bicycle(batch, side * 9.97, south, side < 0 ? '#e06846' : '#138b88')
    for (const south of [30.9, -1, -39]) {
      const east = side * 10.1
      batch.block(east, south, 1, 2.2, 1.96)
      batch.box(steel, east, 0.16, south, 1.04, 0.32, 2.15)
      batch.box('#9ca9b7', east, 1.03, south, 0.91, 1.53, 2.03)
      batch.box('#c2c9d0', east, 1.82, south, 1, 0.11, 2.14)
      batch.panel(shade, east, 0.013, south, 2.05, 3.75, 0, undefined, -Math.PI / 2)
      for (const offset of [-0.51, 0.51]) {
        batch.box('#bdc6ca', east - side * 0.47, 1.07, south + offset, 0.048, 1.39, 0.95)
        batch.panel(warning, east - side * 0.5, 1.29, south + offset, 0.28, 0.32, -side * Math.PI / 2)
        batch.box(steel, east - side * 0.51, 0.98, south + offset + 0.33, 0.05, 0.19, 0.047)
        batch.box('#f4f3e1', east - side * 0.5, 1.61, south + offset, 0.024, 0.096, 0.48)
        for (let slit = 0; slit < 5; slit++) batch.box(steel, east - side * 0.5, 0.53 + slit * 0.05, south + offset, 0.03, 0.023, 0.56)
      }
      for (const offset of [-1.32, 1.32]) {
        const post = east - side * 0.45
        batch.pole(black, post, 0.065, south + offset, 0.155, 0.13)
        batch.pole(gold, post, 0.47, south + offset, 0.096, 0.89)
        for (const up of [0.58, 0.77]) batch.pole(white, post, up, south + offset, 0.098, 0.096)
      }
    }
    const east = side * 5.64
    for (const south of [46, 28, 7, -12, -32, -52]) {
      batch.block(east, south, 0.3, 0.3, 8)
      batch.pole('#808694', east, 4, south, 0.112, 8)
      batch.pole(black, east, 0.81, south, 0.137, 1.62)
      for (let band = 0; band < 5; band++) {
        batch.add('post', gold, east, 0.19 + band * 0.29, south, 0.145, 0.16, 0.17, new THREE.Euler(0.54, 0, 0))
      }
      batch.rod(steel, [east, 5.7, south], [east - side * 1.86, 6.25, south], 0.057)
      batch.box(steel, east - side * 2.1, 6.22, south, 1.21, 0.16, 0.37)
      batch.box('#fff5bf', east - side * 2.1, 6.13, south, 1.14, 0.05, 0.32)
      batch.box(steel, east, 7.65, south, 1.52, 0.11, 0.12)
      const red = '#ed3931'
      batch.pole(black, east, 0.075, south - 0.69, 0.19, 0.15)
      batch.pole(red, east, 0.45, south - 0.69, 0.126, 0.82)
      batch.pole(red, east, 0.78, south - 0.69, 0.16, 0.09)
      batch.add('ball', red, east, 0.84, south - 0.69, 0.137, 0.13, 0.137)
      batch.rod(red, [east - 0.23, 0.57, south - 0.69], [east + 0.23, 0.57, south - 0.69], 0.088)
      batch.block(east, south - 0.69, 0.48, 0.32, 0.97)
    }
    for (const offset of [-0.59, 0, 0.59]) batch.box(black, east + offset, 7.76, -3, 0.025, 0.025, 99)
  }
}
