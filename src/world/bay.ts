import * as THREE from 'three'
import { Batch, paint, random } from './batch'
import { bridge, coast, lots } from './layout'
import type { storefronts } from './streets'
import type { atmosphere } from './sky'
import vertexShader from '../shaders/sea.vert?raw'
import fragmentShader from '../shaders/sea.frag?raw'

export function bay(scene: THREE.Scene, batch: Batch, detail: Batch, shops: ReturnType<typeof storefronts>, uniforms: ReturnType<typeof atmosphere>['uniforms']) {
  const roll = random(132)
  const map = paint(512, 512, ctx => {
    ctx.fillStyle = '#8faabd'
    ctx.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 10; col++) {
        ctx.fillStyle = roll() < 0.12 ? (col % 2 ? '#aed6e6' : '#ffe8b4') : `hsl(206 39% ${36 + roll() * 17}%)`
        ctx.fillRect(col * 51.2 + 1, row * 32, 49, 24)
      }
    }
  })
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  const windows = new THREE.MeshPhongMaterial({ map, specular: '#94cdf9', shininess: 12 })
  const facade = new THREE.MeshPhongMaterial({ map, color: '#91dcd9', specular: '#93d2dc', shininess: 9 })
  const styles = random(77)
  function tower(east: number, south: number, width: number, height: number, depth = width, accessible = false) {
    const color = ['#c3cfdb', '#90a6b7', '#ffebd9', '#d3cdc6'][Math.floor(roll() * 4)]
    const style = Math.floor(styles() * 4)
    batch.box(color, east, height / 2 - 1, south, width, height + 2, depth)
    if (accessible) {
      batch.block(east, south, width, depth, height)
      batch.box('#b1c2cd', east, height + 1.25, south, 5, 2.5, 4)
      batch.box('#e2e4df', east, height + 2.55, south, 5.3, 0.14, 4.3)
      batch.block(east, south, 5, 4, height + 2.62, height)
      for (const side of [-1, 1]) {
        batch.box('#a5b2bf', east, height + 0.18, south + side * (depth / 2 - 0.1), width, 0.37, 0.2)
        batch.box('#a5b2bf', east + side * (width / 2 - 0.1), height + 0.18, south, 0.2, 0.37, depth)
        batch.box('#56657b', east, height + 1.24, south + side * 2.03, 3.65, 1.57, 0.078)
        for (let vent = -3; vent <= 3; vent++) {
          batch.box('#a5b2bd', east, height + 1.24 + vent * 0.21, south + side * 2.09, 3.56, 0.086, 0.081)
        }
        for (const offset of [-0.38, 0.38]) batch.rod('#6d8093', [east + side * 2.5, height + 0.47, south + offset],
          [east + side * 3.99, height + 0.47, south + offset], 0.12)
        batch.box('#788691', east + side * 4.5, height + 0.52, south, 1.3, 1.04, 2.5)
        batch.block(east + side * 4.5, south, 1.3, 2.5, height + 1.04, height)
        for (const vent of [-0.6, 0.6]) batch.pole('#364453', east + side * 4.5, height + 1.07, south + vent, 0.48, 0.09)
      }
      for (let up = 4.5; up < height; up += 7.3) batch.box('#d9d9d1', east, up, south, width + 0.5, 0.23, depth + 0.5)
    } else if (style === 0) {
      batch.box('#819aa9', east, height, south, width * 0.63, 2.4, width * 0.7)
    } else if (style === 1) {
      batch.box(color, east, height + 1.2, south, width * 0.74, 3.8, width * 0.74)
      batch.box('#537795', east, height + 3.1, south, width * 0.57, 1.5, width * 0.57)
    } else if (style === 2) {
      for (let up = 5; up < height; up += 5) batch.box(color, east, up, south, width + 0.46, 0.4, width + 0.46)
    } else {
      for (const side of [-1, 1]) {
        batch.box('#f3eadb', east + side * width * 0.32, height / 2, south, 0.48, height + 1.5, width + 0.38)
        batch.box('#f3eadb', east, height / 2, south + side * width * 0.32, width + 0.38, height + 1.5, 0.48)
      }
    }
    for (let face = 0; face < 4; face++) {
      const angle = face * Math.PI / 2
      const span = face % 2 ? depth : width, half = (face % 2 ? width : depth) / 2
      batch.local(east + Math.sin(angle) * half, south + Math.cos(angle) * half, angle, () => {
        batch.panel(style % 2 ? facade : windows, 0, height / 2 + 1.95, 0.027, span * 0.93, height - 5.2, 0, [0, 0, 1, height / 42])
        if (!accessible) return
        const index = (face * 3 + style * 2) % 10
        batch.box('#273856', 0, 2.08, 0.06, span - 0.28, 4.15, 0.14)
        for (let pane = -2; pane <= 2; pane++) {
          batch.panel(shops.displays, pane * span * 0.186, 1.54, 0.15, span * 0.176, 2.76, 0, [(pane + 2) % 3 / 3, 0, 1 / 3, 1])
        }
        batch.panel(shops.signs, 0, 3.57, 0.16, Math.min(7, span - 0.5), 1.1, 0,
          [(index % 2 * 1024 + 2) / 2048, (Math.floor(index / 2) * 400 + 2) / 2048, 795 / 2048, 178 / 2048])
        batch.box('#576b83', 0, 3, 0.6, span - 0.18, 0.1, 1.35)
        batch.box('#f7deb3', 0, 2.96, 1.28, span - 0.19, 0.08, 0.06)
        if (face % 2) return
        for (const up of [5, 12.3]) {
          if (up + 1 > height) continue
          batch.box('#dfe1e6', 0, up, 0.46, span * 0.75, 0.17, 1)
          batch.box('#37455e', 0, up + 0.95, 0.89, span * 0.75, 0.08, 0.07)
          for (let bar = -6; bar <= 6; bar++) batch.box('#536177', bar * span * 0.06, up + 0.5, 0.89, 0.047, 0.92, 0.05)
        }
      })
      if (accessible) detail.local(east + Math.sin(angle) * half, south + Math.cos(angle) * half, angle, () => {
        detail.box('#dce2e0', span * 0.37, 6, 0.33, 1.04, 0.74, 0.56)
        detail.add('post', '#46596a', span * 0.37, 6, 0.614, 0.32, 0.025, 0.32, new THREE.Euler(Math.PI / 2, 0, 0))
        for (let vent = -3; vent <= 3; vent++) detail.box('#a5b4b8', span * 0.37, 6 + vent * 0.078, 0.638, 0.63, 0.021, 0.027)
      })
    }
    if (height > 43 && !accessible) batch.pole('#9d9fb1', east, height + 3, south, 0.17, 7)
  }
  for (const { east, south, width, depth } of lots) tower(east, south, width, 16 + roll() * (Math.abs(east) < 30 ? 6 : 40), depth, true)
  batch.block(-65, -98, 7.4, 7.4, 85, -2)
  batch.pole('#7792b2', -65, 40, -98, 3.7, 85)
  for (const up of [65, 72, 83]) {
    batch.pole('#f5ede8', -65, up, -98, 7.2, 1.2)
    batch.pole('#465a85', -65, up + 1.4, -98, 6.4, 1.6)
    batch.block(-65, -98, 13, 13, up + 2.2, up - 0.6)
  }
  batch.pole('#d3dae1', -65, 91, -98, 0.42, 15)
  batch.block(-65, -98, 0.85, 0.85, 98.5, 85)
  batch.pole('#6d8693', -65, -1, -98, 9, 3)
  batch.block(-65, -98, 14, 14, 0.5, -2)
  for (const side of [-1, 1]) {
    for (let row = -3; row <= 4; row++) tower(side * 128, row * 18, 16, 23 + roll() * 51)
    for (let lot = 0; lot < 7; lot++) {
      tower(side * (8 + lot * 16), 89, 13, 14 + roll() * 32)
      tower(side * (23 + lot * 16), -158 - roll() * 22, 13, 20 + roll() * 60)
    }
    batch.box('#7b8a99', side * 67, -1.9, -166, 112, 3, 40)
    batch.box('#465564', side * 114.8, 0.56, 1.5, 0.32, 1.25, 153)
    batch.block(side * 114.8, 1.5, 0.32, 153, 1.2)
    batch.box('#4e6279', 0, 5.65, bridge + side * 3.37, 590, 1.08, 0.23)
    batch.box('#d9dbd2', 0, 6.2, bridge + side * 3.37, 590, 0.08, 0.26)
    batch.box('#f5cf84', side * 114.2, 5.78, bridge, 0.23, 1.25, 6.65)
    batch.block(side * 114.2, bridge, 0.23, 6.65, 6.405, 5.125)
    for (let pier = 116; pier <= 284; pier += 40) batch.box('#697b89', side * pier, 0.82, bridge, 2.34, 7, 6.5)
    batch.block(0, bridge + side * 3.37, 229, 0.23, 6.19, 5.1)
    batch.box('#fdf4d3', 0, 5.15, bridge + side * 2.8, 229, 0.025, 0.12)
    for (const south of [coast + 0.35, 77.7]) {
      for (const up of [0.35, 0.69, 1.08]) batch.box('#38566c', side * 57.5, up, south, 115, 0.062, 0.075)
      for (let post = 0; post < 58; post++) batch.pole('#40617b', side * (post * 2 + 0.5), 0.54, south, 0.062, 1.12)
      batch.block(side * 57.5, south, 115, 0.15, 1.15)
    }
  }
  batch.box('#586579', 0, 4.6, bridge, 590, 1.05, 7)
  batch.block(0, bridge, 229, 7, 5.125, 4.075)
  for (let mark = -110; mark <= 110; mark += 5) batch.box('#ffda54', mark, 5.15, bridge, 2.8, 0.022, 0.13)
  for (const pier of [-80, -31, 18, 67]) {
    for (const offset of [-3, 3]) {
      batch.block(pier, bridge + offset, 1.3, 1.1, 23, -3)
      batch.box('#f57959', pier, 10, -117 + offset, 1.3, 26, 1.1)
      for (let line = -5; line <= 5; line++) {
        if (line !== 0) batch.rod('#f7e9d8', [pier, 22, -117 + offset], [pier + line * 4.5, 5, -117 + offset], 0.078)
      }
    }
    batch.box('#f57959', pier, 21.2, -117, 1.2, 1.25, 7)
    batch.block(pier, bridge, 1.2, 7, 21.825, 20.575)
  }
  const sea = new THREE.PlaneGeometry(800, 700).rotateX(-Math.PI / 2).translate(0, -2, -100)
  scene.add(new THREE.Mesh(sea, new THREE.RawShaderMaterial({ vertexShader, fragmentShader, uniforms })))
}
