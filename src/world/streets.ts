import * as THREE from 'three'
import { Batch, halo, paint, random } from './batch'
import { avenues, crossStreets, coast } from './layout'
import { shopfront, upperFloor } from './retail'

const roll = random(2026)
const ink = '#24354d'
const frontage = 11.5
export const shops = [
  ['手作工坊', 'HANAMI  TEA', '#da5067', '#ffbe92'], ['黑胶唱片', 'LOOP  RECORDS', '#182945', '#ff6837'],
  ['森野便利', 'MORI  MART', '#037e82', '#88eac4'], ['晴空书店', 'SORA  BOOKS', '#345ba6', '#f2d275'],
  ['麦穗烘焙', 'MUGI  BAKERY', '#ca6134', '#ffe69a'], ['白熊冰室', 'POLAR  ICE', '#2198b3', '#d4fff7'],
  ['千羽拉面', 'CHIBA  RAMEN', '#b73134', '#ffb548'], ['春日花店', 'HARU  FLORIST', '#478062', '#ffdeba'],
  ['橘子汽水', 'ORANGE  POP', '#f07330', '#fff4ac'], ['星海相机', 'HOSHI  PHOTO', '#34405c', '#76ecfc'],
]

function signage() {
  const map = paint(2048, 2048, ctx => {
    shops.forEach(([name, roman, color, accent], index) => {
      ctx.save()
      ctx.translate((index % 2) * 1024, Math.floor(index / 2) * 400)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 1024, 400)
      ctx.fillStyle = accent
      ctx.fillRect(0, 7, 800, 6)
      ctx.fillRect(0, 165, 800, 7)
      ctx.fillStyle = '#171a27'
      ctx.fillRect(816, 0, 139, 400)
      ctx.strokeStyle = '#ff573a'
      ctx.lineWidth = 5
      ctx.strokeRect(826, 9, 116, 382)
      ctx.beginPath()
      ctx.arc(89, 88, 57, 0, Math.PI * 2)
      ctx.stroke()
      ctx.textAlign = 'center'
      const text = (value: string, size: number, left: number, top: number, fill = '#fff9e9') => {
        ctx.fillStyle = fill
        ctx.font = `900 ${size}px sans-serif`
        ctx.fillText(value, left, top)
      }
      text(roman[0], 83, 89, 118, accent)
      Array.from(name).forEach((letter, num) => {
        text(letter, 94, 240 + num * 136, 108)
        text(letter, 86, 884, 100 + num * 91)
      })
      text(roman.split('').join(' '), 25, 452, 150, accent)
      for (let poster = 0; poster < 4; poster++) {
        const left = poster * 200
        ctx.fillStyle = poster % 2 ? '#fff0ca' : accent
        ctx.fillRect(left, 188, 200, 212)
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(left + 100, 276, 61, 0, Math.PI * 2)
        ctx.fill()
        text(['夏', '新', '特', '旬'][poster], 76, left + 100, 303)
        text(['SUMMER', 'NEW!', 'SALE', 'SPECIAL'][poster], 28, left + 100, 377, color)
      }
      ctx.restore()
    })
  })
  return new THREE.MeshBasicMaterial({ map, toneMapped: false })
}

function relief(map: THREE.CanvasTexture) {
  const canvas = map.image as HTMLCanvasElement
  const { width, height } = canvas
  const source = canvas.getContext('2d')!.getImageData(0, 0, width, height).data
  const pixels = new Uint8Array(width * height * 4)
  const sample = (col: number, row: number) => source[((row & (height - 1)) * width + (col & (width - 1))) * 4 + 1]
  for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) {
    const offset = ((height - row - 1) * width + col) * 4
    pixels[offset] = 128 + (sample(col - 1, row) - sample(col + 1, row)) * 0.48
    pixels[offset + 1] = 128 + (sample(col, row + 1) - sample(col, row - 1)) * 0.48
    pixels[offset + 2] = pixels[offset + 3] = 255
  }
  const normal = new THREE.DataTexture(pixels, width, height)
  normal.wrapS = normal.wrapT = THREE.RepeatWrapping
  normal.generateMipmaps = true
  normal.minFilter = THREE.LinearMipmapLinearFilter
  normal.magFilter = THREE.LinearFilter
  normal.needsUpdate = true
  return normal
}

export function ground(batch: Batch, detail: Batch) {
  const paving = paint(1024, 1024, ctx => {
    ctx.fillStyle = '#9a9fa8'
    ctx.fillRect(0, 0, 1024, 1024)
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 16; col++) {
        ctx.fillStyle = '#f1ede8'
        ctx.fillRect(col * 64 + 1, row * 128 + 1, 62, 126)
        ctx.fillStyle = `hsl(32 9% ${80 + roll() * 6}%)`
        ctx.fillRect(col * 64 + 3, row * 128 + 3, 60, 124)
      }
    }
  })
  const asphalt = paint(512, 512, ctx => {
    ctx.fillStyle = '#646979'
    ctx.fillRect(0, 0, 512, 512)
    for (let index = 0; index < 44000; index++) {
      ctx.fillStyle = roll() > 0.5 ? '#292d482e' : '#cbd7f52d'
      ctx.fillRect(roll() * 512, roll() * 512, 1 + roll(), 1 + roll())
    }
  })
  const tactile = paint(128, 128, ctx => {
    ctx.fillStyle = '#cb8616'
    ctx.fillRect(0, 0, 128, 128)
    ctx.fillStyle = '#ffcf23'
    ctx.fillRect(1, 1, 126, 126)
    for (let num = 0; num < 5; num++) {
      ctx.fillStyle = '#c78011'
      ctx.fillRect(num * 24 + 9, 9, 14, 113)
      ctx.fillStyle = '#fff191'
      ctx.fillRect(num * 24 + 11, 6, 13, 113)
      ctx.fillStyle = '#ffda32'
      ctx.fillRect(num * 24 + 11, 8, 10, 111)
    }
  })
  const surface = (map: THREE.CanvasTexture, size: number) => {
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    const material = new THREE.MeshPhongMaterial({ map, normalMap: map === asphalt ? null : relief(map), specular: '#161d24' })
    return (east: number, up: number, south: number, width: number, depth: number, yaw = 0) =>
      batch.panel(material, east, up, south, width, depth, yaw, [0, 0, width / size, depth / size], -Math.PI / 2)
  }
  const tile = surface(paving, 5.6)
  const road = surface(asphalt, 6)
  const strip = surface(tactile, 0.42)
  batch.box('#8696a3', 0, -1.65, 1.5, 230, 3, 153)
  road(0, -0.09, 1.5, 230, 153)
  const slab = paint(256, 256, ctx => {
    ctx.fillStyle = '#90979e'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = '#ecebdc'
    ctx.fillRect(1, 1, 254, 254)
    ctx.fillStyle = '#cbccca'
    ctx.fillRect(3, 3, 251, 251)
  })
  surface(slab, 1.48)(0, 0, (coast - 60.5) / 2, 230, -60.5 - coast)
  strip(0, 0.012, -63, 0.42, 230, Math.PI / 2)
  function lane(start: number, end: number, half: number, crossing: boolean) {
    const center = (start + end) / 2, length = end - start
    for (const side of [-1, 1]) {
      batch.box('#c6c6c8', side * half, -0.075, center, 0.18, 0.16, length)
      batch.box('#ffbc28', side * 0.119, -0.078, center, 0.088, 0.01, length - 5)
      batch.box('#f6f5ee', side * (half - 0.38), -0.077, center, 0.11, 0.01, length)
      if (crossing && length >= 13) {
        for (let bar = -6; bar <= 6; bar++) batch.box('#fffefa', bar * 0.627, -0.065, center + side * (length / 2 - 1.8), 0.37, 0.01, 2.7)
      }
    }
  }
  for (const east of avenues) {
    const rows = east ? [-56, -8, 27, 62, 82.5] : [...crossStreets, 82.5]
    for (let index = 1; index < rows.length; index++) {
      const start = rows[index - 1] + 4.5, end = rows[index] - 4.5
      batch.local(east, 0, 0, () => lane(start, end, 5.1, true))
      for (const side of [-1, 1]) {
        strip(east + side * 8, 0.007, (start + end) / 2, 0.42, end - start)
        for (let south = start + 0.5; south < end; south++) {
          detail.add('curb', '#d2d1cd', east + side * 5.1, 0.006, south, 1, 1, 1)
          if (!east) for (let rib = -2; rib <= 2; rib++) detail.box('#ffdc43', side * 8 + rib * 0.078, 0.009, south, 0.032, 0.008, 0.926)
        }
        for (let south = start + 6; south < end - 3; south += 13) {
          const across = east + side * 4.91
          detail.box(ink, across, -0.084, south, 0.2, 0.016, 0.71)
          for (let vent = -4; vent <= 4; vent++) detail.box('#7e858e', across, -0.072, south + vent * 0.073, 0.2, 0.012, 0.032)
          if (side > 0) {
            detail.add('tire', ink, east + 1.37, -0.089, south, 0.384, 0.022, 0.384)
            detail.add('ring', '#909699', east + 1.37, -0.075, south, 0.32, 0.32, 0.16, new THREE.Euler(Math.PI / 2, 0, 0))
            for (let slot = -3; slot <= 3; slot++) detail.box('#556071', east + 1.37, -0.074, south + slot * 0.068, 0.363, 0.012, 0.032)
          }
        }
      }
    }
  }
  const columns = [-120.1, ...avenues, 120.1]
  for (let index = 1; index < columns.length; index++) {
    const start = columns[index - 1] + 5.1, end = columns[index] - 5.1
    const center = (start + end) / 2, width = end - start
    const rows = Math.abs(center) > 33 ? [-56, -8, 27, 62, 82.5] : [...crossStreets, 82.5]
    for (let row = 1; row < rows.length; row++) {
      const north = rows[row - 1] + 4.5, south = rows[row] - 4.5
      tile(center, 0, (north + south) / 2, width, south - north)
      for (const along of [north + 1.75, south - 1.75]) strip(center, 0.011, along, 0.42, width, Math.PI / 2)
      batch.local(0, rows[row - 1], Math.PI / 2, () => lane(start, end, 4.5, true))
    }
  }
  for (const south of [10, -36, 49]) {
    for (let index = -7; index <= 7; index++) batch.box('#f5f2eb', index * 0.66, -0.055, south, 0.39, 0.01, 3.2)
  }
  for (const side of [-1, 1]) for (let south = 3; south < 56; south += 5) {
    batch.box('#efeee6', side * 2.58, -0.074, south, 0.09, 0.01, 2.3)
  }
}

export function storefronts(batch: Batch, detail: Batch) {
  const signs = signage()
  for (const side of [-1, 1]) {
    for (let lot = -2; lot <= 7; lot++) {
      if (lot >= 3 && lot <= 5) continue
      const index = (lot + (side < 0 ? 11 : 15)) % shops.length
      const south = 32 - 10 * lot
      const [, , color, accent] = shops[index]
      const floors = 2 + Math.floor(roll() * 3)
      const height = 4.2 + floors * 3.15
      const wall = ['#eed7bb', '#c0c8d0', '#fbebd1', '#b57664', '#c1ced5'][index % 5]
      const along = (offset: number) => side * (frontage - offset)
      const facade = (shade: string, offset: number, up: number, across: number, thick: number, high: number, wide: number) =>
        batch.box(shade, along(offset), up, south + across, thick, high, wide)
      const uv = (left: number, top: number, width: number, high: number) =>
        [(left + index % 2 * 1024) / 2048, (top + Math.floor(index / 2) * 400) / 2048, width / 2048, high / 2048]
      facade(wall, -6.55, height / 2, 0, 10.9, height, 9.98)
      facade(wall, -0.665, (height + 4.1) / 2, 0, 0.87, height - 4.1, 9.98)
      for (const edge of [-4.895, 4.895]) facade(wall, -0.56, height / 2, edge, 1.12, height, 0.19)
      const angle = -side * Math.PI / 2
      batch.local(along(0), south, angle, () => detail.local(along(0), south, angle, () => {
        shopfront(batch, detail, index, 9.98, color, accent, signs)
        for (let floor = 0; floor < floors; floor++) {
          upperFloor(batch, detail, 9.98, 5.65 + floor * 3.15, wall, index % 2 === 0 || floor === 0)
        }
        for (const end of [-4.29, 4.29]) {
          batch.rod(ink, [end, 2.45, 0.11], [end, 2.88, 1.43], 0.039)
          batch.rod(ink, [end, 4.15, 0.26], [end, 4.34, 1.14], 0.038)
          batch.box(ink, end, 4.31, 1.12, 0.415, 0.16, 0.208)
          batch.add('glow', '#fff2bb', end, 4.227, 1.11, 0.351, 0.034, 0.179)
          if (index % 3 === 1) batch.pole(ink, end, 1.46, 1.4, 0.067, 2.92)
        }
      }))
      facade('#ecede6', -5.9, height, 0, 12.5, 0.26, 10)
      const roof = index % 2 ? 1 : -1
      batch.block(along(-4.6), south + roof * 2.2, 3.3, 3.7, height + 1.8, height)
      facade('#a3b3c0', -4.6, height + 0.85, roof * 2.2, 3, 1.6, 3.4)
      facade('#d7dfde', -4.6, height + 1.71, roof * 2.2, 3.3, 0.17, 3.7)
      facade('#465569', -3.08, height + 0.89, roof * 2.2, 0.052, 0.94, 2.63)
      for (let slit = -2; slit <= 2; slit++) facade('#a9b5b9', -3.03, height + 0.89 + slit * 0.18, roof * 2.2, 0.081, 0.072, 2.55)
      for (const offset of [-4.89, 4.89]) facade('#babdc1', -6, height + 0.28, offset, 12, 0.51, 0.17)
      facade('#ccc8c2', 0, height + 0.28, 0, 0.18, 0.51, 9.93)
      for (let unit = 0; unit <= index % 3; unit++) {
        const offset = 1.45 + unit * 1.2
        batch.block(along(-offset), south - roof * 2.6, 1, 1.28, height + 1.17, height)
        facade('#a4adb8', -offset, height + 0.62, -roof * 2.6, 0.99, 1.02, 1.28)
        batch.pole('#445363', along(-offset), height + 1.15, south - roof * 2.6, 0.39, 0.04)
      }
      if (index % 3 === 0) {
        batch.block(along(-8), south, 2.6, 2.6, height + 2.34, height)
        batch.pole('#7e97a5', along(-8), height + 1.1, south, 1.31, 2.2)
        for (const up of [0.53, 1.8, 2.27]) batch.pole('#dfe7e6', along(-8), height + up, south, 1.36, 0.13)
      }
      facade(color, 0.28, 3.55, 0, 0.63, 1.14, 9.96)
      for (const top of [3.023, 4.1]) facade(ink, 0.594, top, 0, 0.12, 0.073, 9.99)
      batch.panel(signs, along(0.605), 3.55, south, 6.5, 1.12, -side * Math.PI / 2, uv(2, 2, 795, 178))
      facade(ink, 0.72, 2.96, 0, 1.54, 0.14, 9.94)
      facade(accent, 1.5, 2.97, 0, 0.035, 0.062, 9.95)
      if (index % 2 === 0) {
        for (let stripe = -8; stripe <= 8; stripe++) {
          const cloth = stripe % 2 === 0 ? color : '#fff3d4'
          batch.add('box', cloth, along(0.97), 2.85, south + stripe * 0.55, 1.47, 0.07, 0.55, new THREE.Euler(0, 0, side * 0.24))
          batch.add('ball', cloth, along(1.67), 2.66, south + stripe * 0.55, 0.052, 0.137, 0.29)
        }
      }
      const lamp = -4.52
      for (const up of [3.38, 6.18]) facade(ink, 0.9, up, lamp, 1.8, 0.105, 0.11)
      facade('#101925', 1.12, 4.78, lamp, 1.19, 3.19, 0.28)
      for (const edge of [-1, 1]) {
        facade('#ee5138', 1.12 + edge * 0.554, 4.78, lamp, 0.047, 3.106, 0.306)
        facade('#ee5138', 1.12, 4.78 + edge * 1.545, lamp, 1.15, 0.046, 0.306)
      }
      for (const face of [-1, 1]) {
        batch.panel(halo, along(1.12), 4.78, south + lamp + face * 0.19, 2.75, 5, 0)
        batch.panel(signs, along(1.12), 4.78, south + lamp + face * 0.15, 1.07, 3.05, face === 1 ? 0 : Math.PI, uv(817, 1, 134, 396))
      }
    }
  }
  return { signs }
}
