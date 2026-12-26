import * as THREE from 'three'
import { Batch } from './batch'
import { bridge } from './layout'

const stone = '#f0d7b6', brick = '#a55246', copper = '#345b60', brass = '#efb755', ink = '#253447'

export function clockTower(city: Batch) {
  city.local(-8.56, -46.6, 0, () => {
    for (const side of [-1, 1]) {
      city.box(brick, side * 2.371, 2.34, 0, 1.09, 4.68, 5.2)
      city.box(stone, side * 2.371, 0.39, 0, 1.2, 0.78, 5.45)
      city.box(stone, side * 2.371, 3.13, 0, 1.2, 0.46, 5.39)
    }
    city.box(brick, 0, 12.58, 0, 5.79, 16.4, 5.2)
    for (const up of [5.36, 11.6, 16.72, 20.86, 23.61]) {
      city.box(stone, 0, up, 0, 6.37, 0.33, 5.89)
      city.box(ink, 0, up - 0.28, 0, 6.09, 0.22, 5.65)
    }
    for (const side of [-1, 1]) for (const face of [-1, 1]) {
      city.box(stone, side * 2.66, 12.74, face * 2.55, 0.45, 16.1, 0.36)
      city.add('arch', stone, 0, 3.16, face * 2.66, 1.833, 1.412, 1.5)
      for (const up of [6.9, 9.84, 13.86]) {
        city.box(ink, side * 0.95, up, face * 2.628, 1.09, 2.05, 0.12)
        city.box(brass, side * 0.95, up, face * 2.709, 0.07, 2.05, 0.06)
        city.box(stone, side * 0.95, up - 1.08, face * 2.69, 1.35, 0.19, 0.27)
      }
    }
    for (const face of [-1, 1]) {
      city.add('tire', '#fff0bd', 0, 18.779, face * 2.66, 1.651, 0.29, 1.651, new THREE.Euler(Math.PI / 2, 0, 0))
      for (const radius of [1.73, 1.61]) city.add('ring', radius > 1.7 ? ink : brass, 0, 18.779, face * 2.812, radius, radius, 1.46)
      for (let hour = 0; hour < 12; hour++) {
        const angle = hour * Math.PI / 6
        city.add('box', ink, Math.sin(angle) * 1.326, 18.779 + Math.cos(angle) * 1.326, face * 2.825,
          0.086, hour % 3 ? 0.21 : 0.33, 0.044, new THREE.Euler(0, 0, -angle))
      }
      city.rod(ink, [0, 18.779, face * 2.86], [-0.69, 19.205, face * 2.86], 0.088)
      city.rod(ink, [0, 18.779, face * 2.86], [1.026, 19.49, face * 2.86], 0.057)
      city.add('ball', brass, 0, 18.779, face * 2.91, 0.15, 0.15, 0.14)
    }
    city.box(copper, 0, 21.24, 0, 5.79, 0.54, 5.39)
    city.box(ink, 0, 22.49, 0, 4.28, 2.01, 4.1)
    for (const face of [-1, 1]) for (let post = -2; post <= 2; post++) city.box(stone, post * 1.11, 22.49, face * 2.15, 0.24, 2, 0.25)
    for (let level = 0; level < 9; level++) {
      const span = 6.32 - 0.69 * level
      city.box(copper, 0, 23.98 + level * 0.32, 0, span, 0.35, span)
    }
    city.pole(brass, 0, 27.1, 0, 0.088, 2.63)
    city.add('ball', brass, 0, 27.82, 0, 0.233, 0.233, 0.233)
  })
  city.local(-17.51, -46.1, 0, () => {
    for (const side of [-1, 1]) {
      city.add('box', copper, side * 3.15, 21.18, 0, 7.57, 0.35, 8.44, new THREE.Euler(0, 0, -side * 0.51))
      city.add('box', stone, side * 3.15, 21.18, 4.25, 7.6, 0.48, 0.23, new THREE.Euler(0, 0, -side * 0.51))
    }
    for (let layer = 0; layer < 9; layer++) city.box(brick, 0, 18.93 + layer * 0.42, 0, 11.92 - layer * 1.27, 0.46, 8.16)
    city.add('ring', stone, 0, 20.36, 4.156, 0.973, 0.973, 1.22)
    for (let spoke = 0; spoke < 6; spoke++) city.add('box', stone, 0, 20.36, 4.16, 0.052, 1.92, 0.063, new THREE.Euler(0, 0, spoke * Math.PI / 6))
  })
}

export function skyline(city: Batch) {
  const silver = '#b9cddd', blue = '#476080'
  city.local(63, -94, 0, () => {
    city.add('tire', blue, 0, 31.5, 0, 2.34, 69, 2.34)
    city.add('tire', silver, 0, -1, 0, 8.2, 3.8, 8.2)
    for (const [up, radius] of [[54, 5.8], [56, 7.1], [58, 7.7], [60, 6.2], [68, 3.1]]) {
      city.add('tire', blue, 0, up, 0, radius, 1.71, radius)
      city.add('tire', silver, 0, up + 0.93, 0, radius + 0.27, 0.34, radius + 0.27)
    }
    city.pole('#e6c6ab', 0, 72.71, 0, 0.55, 21.1)
    for (let light = 0; light < 5; light++) city.add('glow', '#ff644d', 0, 71 + light * 3, 0, 1.19, 0.75, 1.19)
  })
  city.local(-38, -95, 0, () => {
    const radius = (level: number) => 11 - 0.32 * level + 0.005 * level ** 2
    for (let level = 0; level < 27; level++) {
      const span = radius(level)
      city.add('tire', level % 3 ? '#446480' : '#547896', 0, level * 4, 0, span, 4.1, span)
      city.add('tire', level % 5 === 0 ? silver : '#2c4864', 0, level * 4 + 1.88, 0, span + 0.18, 0.34, span + 0.18)
    }
    for (let rib = 0; rib < 9; rib++) {
      const point = (tier: number) => {
        const angle = rib * 2 * Math.PI / 9 + tier * 0.049, span = radius(tier) + 0.39
        return [Math.sin(angle) * span, tier * 4 - 1, Math.cos(angle) * span]
      }
      for (let tier = 0; tier < 27; tier += 3) city.rod(silver, point(tier), point(tier + 3), 0.253)
    }
  })
  for (const east of [-95, -78]) {
    city.box(blue, east, 37, -96, 13.5, 79, 14)
    for (const side of [-1, 1]) {
      for (let bar = -3; bar <= 3; bar++) city.box(silver, east + bar * 2, 38, -96 + side * 7.1, 0.25, 81, 0.36)
      for (let row = 0; row < 20; row++) city.box(row % 4 ? '#334962' : silver, east, row * 3.88, -96 + side * 7.08, 13.58, 0.35, 0.31)
    }
  }
  city.box(silver, -86.5, 62, -96, 6, 2.84, 5)
  for (const side of [-1, 1]) {
    const south = bridge + side * 3.24
    const arch = (part: number) => [-50 + part * 3.8, 5.65 + 22 * Math.sin(part / 24 * Math.PI), south]
    for (let part = 0; part < 24; part++) {
      city.rod('#d7443e', arch(part), arch(part + 1), 0.58)
      if (part > 0) city.rod('#a53635', arch(part), [-50 + part * 3.8, 5.2, south], 0.116)
      if (part % 4 === 2) city.box('#bb4037', arch(part)[0], arch(part)[1], bridge, 0.372, 0.45, 6.57)
    }
  }
}
