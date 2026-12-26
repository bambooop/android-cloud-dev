import * as THREE from 'three'
import { Batch, paint, random } from './batch'

export function bay(scene: THREE.Scene) {
  const batch = new Batch()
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
  const windows = new THREE.MeshLambertMaterial({ map })
  const facade = new THREE.MeshLambertMaterial({ map, color: '#91dcd9' })
  const styles = random(77)
  function tower(east: number, south: number, width: number, height: number) {
    const color = ['#c3cfdb', '#90a6b7', '#ffebd9', '#d3cdc6'][Math.floor(roll() * 4)]
    const style = Math.floor(styles() * 4)
    batch.box(color, east, height / 2 - 1, south, width, height + 2, width)
    if (style === 0) {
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
      batch.panel(style % 2 ? facade : windows, east + Math.sin(angle) * (width / 2 + 0.02), height / 2, south + Math.cos(angle) * (width / 2 + 0.02),
        width * 0.91, height - 1.6, angle, [0, 0, 1, height / 42])
    }
    if (height > 43) batch.pole('#9d9fb1', east, height + 3, south, 0.17, 7)
  }
  batch.pole('#7792b2', -65, 40, -110, 3.7, 85)
  for (const up of [65, 72, 83]) {
    batch.pole('#f5ede8', -65, up, -110, 7.2, 1.2)
    batch.pole('#465a85', -65, up + 1.4, -110, 6.4, 1.6)
  }
  batch.pole('#d3dae1', -65, 91, -110, 0.42, 15)
  batch.pole('#6d8693', -65, -1, -110, 9, 3)
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      for (let lot = 0; lot < 9; lot++) {
        if (lot === 4) continue
        tower(side * (37 + row * 21), 66 - lot * 18, 11 + roll() * 5, 12 + roll() * (row === 0 ? 21 : 57))
      }
    }
    for (let lot = 0; lot < 7; lot++) {
      tower(side * (7 + lot * 16), 72, 13, 14 + roll() * 32)
      tower(side * (23 + lot * 16), -158 - roll() * 22, 13, 20 + roll() * 60)
    }
    batch.box('#7b8a99', side * 67, -1.9, -166, 112, 3, 40)
    for (const south of [-69, 61]) {
      batch.box('#445368', side * 5, 0.84, south, 10, 0.08, 0.09)
      for (let num = 0; num < 10; num++) batch.pole('#475b75', side * (num + 0.5), 0.37, south, 0.045, 0.93)
    }
  }
  batch.box('#81a1b0', 0, 4.6, -117, 225, 1.05, 7)
  for (const pier of [-80, -31, 18, 67]) {
    for (const offset of [-3, 3]) {
      batch.box('#f57959', pier, 10, -117 + offset, 1.3, 26, 1.1)
      for (let line = -5; line <= 5; line++) {
        if (line !== 0) batch.rod('#f7e9d8', [pier, 22, -117 + offset], [pier + line * 4.5, 5, -117 + offset], 0.078)
      }
    }
    batch.box('#f57959', pier, 21.2, -117, 1.2, 1.25, 7)
  }
  batch.box('#289bbe', 0, -2.2, -80, 700, 0.3, 500)
  for (let wave = 0; wave < 750; wave++) {
    batch.box(wave % 3 ? '#61d8df' : '#fffbd7', roll() * 200 - 100, -2.02, -70 - roll() * 80, roll() * 4, 0.03, 0.14)
  }
  batch.flush(scene, false)
}
