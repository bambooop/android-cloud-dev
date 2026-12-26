import * as THREE from 'three'
import { Batch, random } from './batch'

const ink = '#23374c', brass = '#efb362', trim = '#b7c8cb', wood = '#975134'
const roll = random(174)
const goods = ['#e45c38', '#ffc973', '#689ab7', '#ffe8c8', '#a16da3', '#3a7768', '#a43743']
const facing = new THREE.Euler(Math.PI / 2, 0, 0)
export function bottle(batch: Batch, east: number, base: number, south: number, color: string) {
  batch.pole(color, east, base + 0.076, south, 0.044, 0.152)
  batch.pole('#fff4cd', east, base + 0.088, south, 0.045, 0.058)
  batch.pole(color, east, base + 0.17, south, 0.026, 0.045)
  batch.pole(ink, east, base + 0.197, south, 0.028, 0.019)
}

function display(batch: Batch, index: number, center: number, width: number) {
  const books = index === 3, florist = index === 7
  const rows = books ? 5 : florist ? 2 : 3
  const left = center - width / 2
  for (const edge of [-1, 1]) batch.box(wood, center + edge * width * 0.5, 1.21, -0.75, 0.07, 1.92, 0.47)
  batch.box('#492d2a', center, 1.2, -0.96, width, 1.87, 0.06)
  for (let row = 0; row < rows; row++) {
    const base = 0.49 + row * (books ? 0.365 : florist ? 0.72 : 0.558)
    const south = florist ? -0.44 - row * 0.25 : -0.68
    batch.box('#bf8050', center, base - 0.043, south, width, 0.082, 0.47)
    batch.box(brass, center, base - 0.02, south + 0.24, width, 0.018, 0.012)
    if (books) {
      let offset = 0.052
      while (offset < width - 0.16) {
        const thickness = 0.049 + roll() * 0.071, height = 0.161 + roll() * 0.118
        const east = left + offset + thickness / 2, front = -0.476 - roll() * 0.054
        batch.box(goods[Math.floor(roll() * goods.length)], east, base + height / 2, front - 0.112, thickness, height, 0.224)
        batch.box('#ffedc8', east, base + height * 0.69, front, thickness * 0.73, 0.029, 0.006)
        offset += thickness + 0.006
      }
      continue
    }
    const count = Math.max(2, Math.floor(width / (index === 2 || index === 8 ? 0.2 : 0.45)))
    for (let item = 0; item < count; item++) {
      const east = left + (item + 0.5) * width / count, color = goods[(item + row) % goods.length]
      if (index === 1 || index === 9) {
        const speaker = !row && index === 1
        batch.box(speaker ? ink : color, east, base + 0.19, south, 0.358, 0.38, speaker ? 0.31 : 0.07)
        const front = south + (speaker ? 0.166 : 0.046)
        batch.add('post', '#111625', east, base + 0.19, front, 0.154, 0.026, 0.154, facing)
        batch.add('post', speaker ? trim : brass, east, base + 0.19, front + 0.015, 0.057, 0.015, 0.057, facing)
      } else if (florist) {
        batch.pole('#ceb499', east, base + 0.103, south, 0.126, 0.206)
        for (const stem of [-1, 0, 1]) {
          const end = east + stem * 0.106, up = base + 0.5 - Math.abs(stem) * 0.093
          batch.rod('#477744', [east, base + 0.19, south], [end, up, south], 0.013)
          batch.add('ball', stem ? '#ff93b9' : '#fff1aa', end, up, south, 0.107, 0.099, 0.11)
          batch.add('ball', '#69ac5b', end, up - 0.115, south, 0.081, 0.04, 0.064)
        }
      } else if (index === 2 || index === 8) {
        if (row === 1) batch.box(color, east, base + 0.15, south, 0.16, 0.3, 0.2)
        else bottle(batch, east, base, south + 0.063, color)
      } else if (index === 4 || row === 0) {
        batch.add('ball', row ? '#df8536' : '#ffba59', east, base + 0.108, south, 0.209, 0.113, 0.17)
        for (const cut of [-0.072, 0.072]) batch.add('ball', '#ffe09c', east + cut, base + 0.188, south, 0.021, 0.026, 0.095)
      } else {
        batch.pole('#fff4dc', east, base + 0.111, south, 0.096, 0.222)
        batch.pole('#763d25', east, base + 0.223, south, 0.085, 0.005)
        batch.add('ring', '#fff4dc', east + 0.099, base + 0.119, south, 0.061, 0.069, 0.143)
      }
    }
  }
}

export function shopfront(city: Batch, detail: Batch, index: number, span: number, color: string,
  accent: string, signs: THREE.Material) {
  const width = (span - 2.44) / 2
  city.box('#3f3741', 0, 1.54, -1.12, span, 3.08, 0.08)
  city.box('#a27a61', 0, 0.052, -0.48, span, 0.104, 1.24)
  city.box(ink, 0, 2.91, -0.49, span, 0.24, 1.28)
  city.box('#4c5769', 0, 3.58, -0.51, span, 1.12, 1.28)
  city.box('#cec3ae', 0, 0.053, 0.14, 2.21, 0.106, 0.68)
  for (const side of [-1, 1]) {
    const across = side * (1.01 + width / 2)
    city.box(color, side * (span / 2 - 0.195), 1.48, -0.43, 0.39, 2.96, 1.36)
    city.box(ink, side * 0.97, 1.47, -0.42, 0.164, 2.94, 1.22)
    city.box(ink, across, 0.21, 0, width, 0.35, 0.31)
    city.box('#8a5a41', across, 0.394, -0.62, width, 0.18, 0.77)
    city.add('glass', '#8dd8ff', across, 1.58, 0.035, width, 2.41, 0.041)
    city.box(trim, across, 1.57, 0.07, 0.057, 2.45, 0.09)
    city.box(trim, across, 2.43, 0.068, width, 0.047, 0.08)
    city.add('glass', '#6aaec5', side * 0.441, 1.39, -0.39, 0.867, 2.56, 0.039)
    city.box(ink, side * 0.446, 2.69, -0.39, 0.91, 0.21, 0.11)
    city.box(ink, side * 0.025, 1.346, -0.38, 0.048, 2.5, 0.087)
    city.box(accent, side * 0.448, 1.065, -0.355, 0.862, 0.082, 0.017)
    city.pole(trim, side * 0.111, 1.28, -0.232, 0.029, 0.66)
    for (const up of [1.01, 1.55]) detail.box(trim, side * 0.111, up, -0.29, 0.05, 0.048, 0.15)
    for (const half of [-1, 1]) {
      const center = across + half * width / 4
      detail.pole(ink, center, 2.655, -0.49, 0.022, 0.29)
      city.add('glow', '#fff1bd', center, 2.5, -0.49, width * 0.36, 0.068, 0.25)
      display(detail, index, center, width * 0.49)
    }
    if (span > 9 && side === -1) {
      const center = -span / 2 + 0.98
      city.box(ink, center, 1.53, 0.118, 0.819, 1.04, 0.091)
      city.box(brass, center, 1.53, 0.166, 0.766, 0.978, 0.014)
      city.panel(signs, center, 1.53, 0.177, 0.723, 0.931, 0,
        [(index % 2 * 1024 + index % 4 * 200 + 1) / 2048, (Math.floor(index / 2) * 400 + 190) / 2048, 198 / 2048, 208 / 2048])
    }
  }
}

export function upperFloor(city: Batch, detail: Batch, span: number, up: number, wall: string, balcony: boolean) {
  const count = Math.max(2, Math.round(span / 3.26)), pitch = span / count
  city.box(wall, 0, up + 1.29, -0.093, span, 0.73, 0.36)
  city.box(wall, 0, up - 1.285, -0.093, span, 0.72, 0.36)
  for (let index = 0; index < count; index++) {
    const center = (index + 0.5) * pitch - span / 2
    city.box('#28415b', center, up, -0.219, pitch - 0.48, 1.94, 0.052)
    city.add('glass', '#8ed0fe', center, up, -0.17, pitch - 0.5, 1.87, 0.03)
    for (const side of [-1, 1]) {
      city.box(wall, center + side * (pitch / 2 - 0.135), up, -0.094, 0.27, 1.86, 0.36)
      detail.box(trim, center + side * (pitch / 2 - 0.289), up, -0.076, 0.065, 1.89, 0.244)
    }
    city.box(trim, center, up, -0.107, 0.066, 1.9, 0.134)
    city.box(trim, center, up + 0.46, -0.108, pitch - 0.53, 0.055, 0.117)
    city.box('#e6dfd3', center, up - 0.99, balcony ? 0.34 : 0.1, pitch - 0.23, 0.153, balcony ? 0.94 : 0.5)
    if (balcony) {
      city.box(ink, center, up - 0.14, 0.762, pitch - 0.29, 0.066, 0.068)
      for (let bar = -3; bar <= 3; bar++) detail.box(ink, center + bar * (pitch - 0.34) / 6, up - 0.554, 0.765, 0.041, 0.83, 0.041)
    }
  }
  const unit = span * 0.5 - 0.77
  city.box('#c5d0ce', unit, up - 0.64, 0.343, 0.967, 0.65, 0.446)
  detail.add('post', '#35495b', unit, up - 0.64, 0.573, 0.273, 0.044, 0.273, facing)
  for (let vent = -3; vent <= 3; vent++) detail.box('#acbac2', unit, up - 0.64 + vent * 0.068, 0.607, 0.71, 0.018, 0.017)
  detail.pole('#9fa6a7', unit + 0.56, up - 0.121, 0.213, 0.044, 1.41)
  detail.box(trim, unit + 0.494, up - 0.79, 0.21, 0.194, 0.086, 0.086)
}
