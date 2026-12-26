import * as THREE from 'three'
import { Batch, paint, random } from './batch'

const roll = random(2026)
const ink = '#24354d'
const frontage = 11.5
export const shops = [
  ['花见茶屋', 'HANAMI  TEA', '#da5067', '#ffbe92'], ['蓝调唱片', 'BLUE  RECORDS', '#182945', '#ff6837'],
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
      ctx.strokeStyle = accent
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
  return new THREE.MeshBasicMaterial({ map })
}

export function ground(batch: Batch) {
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
  const surface = (map: THREE.Texture, size: number) => {
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    const material = new THREE.MeshLambertMaterial({ map })
    return (east: number, up: number, south: number, width: number, depth: number) =>
      batch.panel(material, east, up, south, width, depth, 0, [0, 0, width / size, depth / size], -Math.PI / 2)
  }
  const tile = surface(paving, 5.6)
  const road = surface(asphalt, 6)
  const strip = surface(tactile, 0.42)
  batch.box('#9198a2', 0, -1.16, 2, 250, 2, 146)
  road(0, -0.095, 1, 10.5, 134)
  road(0, -0.09, -8, 250, 9)
  for (const side of [-1, 1]) {
    tile(side * 8.42, 0, 1, 6.44, 134)
    tile(side * 66, -0.02, 0, 110, 140)
    strip(side * 8, 0.01, 1, 0.42, 134)
    batch.box('#b4b4b9', side * 5.2, -0.07, 1, 0.27, 0.17, 134)
    batch.box('#ffbf33', side * 0.115, -0.084, 1, 0.092, 0.01, 134)
    batch.box('#f6f5ee', side * 4.85, -0.082, 1, 0.115, 0.01, 134)
    for (let south = -61; south < 65; south += 5) {
      batch.box('#efeee6', side * 2.58, -0.081, south, 0.09, 0.01, 2.3)
    }
  }
  for (const south of [10, -8, -36, 49]) {
    for (let index = -7; index <= 7; index++) batch.box('#f5f2eb', index * 0.66, -0.07, south, 0.39, 0.01, 3.2)
    for (const side of [-1, 1]) batch.box('#fffdf4', side * 2.5, -0.07, south + side * 2.55, 4.6, 0.01, 0.22)
  }
}

export function storefronts(batch: Batch) {
  const signs = signage()
  const glass = paint(512, 512, ctx => {
    const sky = ctx.createLinearGradient(0, 0, 120, 512)
    sky.addColorStop(0, '#355073')
    sky.addColorStop(0.42, '#88abc0')
    sky.addColorStop(1, '#193349')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 512, 512)
    for (let index = 0; index < 15; index++) {
      ctx.fillStyle = '#11244466'
      ctx.fillRect(index * 38, 160 + roll() * 170, 38, 380)
    }
    ctx.transform(1, 0, -0.5, 1, 0, 0)
    ctx.fillStyle = '#edfaff1f'
    ctx.fillRect(255, 0, 87, 512)
    ctx.fillRect(360, 0, 18, 512)
  })
  const windowPane = new THREE.MeshLambertMaterial({ map: glass })
  for (const side of [-1, 1]) {
    for (let lot = -2; lot <= 9; lot++) {
      if (lot === 4) continue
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
      facade(wall, -6, height / 2, 0, 12, height, 9.98)
      batch.block(along(-6), south, 12, 10, height)
      facade('#ecede6', -5.9, height, 0, 12.5, 0.26, 10)
      const roof = index % 2 ? 1 : -1
      facade('#a3b3c0', -4.6, height + 0.85, roof * 2.2, 3, 1.6, 3.4)
      facade('#d7dfde', -4.6, height + 1.71, roof * 2.2, 3.3, 0.17, 3.7)
      for (const offset of [-4.89, 4.89]) facade('#babdc1', -6, height + 0.28, offset, 12, 0.51, 0.17)
      facade('#ccc8c2', 0, height + 0.28, 0, 0.18, 0.51, 9.93)
      for (let unit = 0; unit <= index % 3; unit++) {
        const offset = 1.45 + unit * 1.2
        facade('#a4adb8', -offset, height + 0.62, -roof * 2.6, 0.99, 1.02, 1.28)
        batch.pole('#445363', along(-offset), height + 1.15, south - roof * 2.6, 0.39, 0.04)
      }
      if (index % 3 === 0) {
        batch.pole('#7e97a5', along(-8), height + 1.1, south, 1.31, 2.2)
        for (const up of [0.53, 1.8, 2.27]) batch.pole('#dfe7e6', along(-8), height + up, south, 1.36, 0.13)
      }
      for (let floor = 0; floor < floors; floor++) {
        const up = 5.65 + floor * 3.15
        facade('#f1e5d9', 0.12, up - 1.19, 0, 0.4, 0.16, 9.98)
        for (const across of [-3.16, 0, 3.16]) {
          facade(ink, 0.05, up, across, 0.14, 2.11, 2.65)
          batch.panel(windowPane, along(0.13), up, south + across, 2.44, 1.91, -side * Math.PI / 2)
          facade('#a1b8c4', 0.145, up, across, 0.06, 1.99, 0.065)
          facade('#63778b', 0.15, up + 0.57, across, 0.08, 0.07, 2.48)
          if (index % 3 === 0) {
            facade('#38516a', 0.62, up - 0.38, across, 0.08, 0.07, 2.75)
            for (let bar = -3; bar <= 3; bar++) facade('#485975', 0.62, up - 0.77, across + bar * 0.44, 0.05, 0.8, 0.04)
          }
        }
      }
      facade(ink, 0.08, 1.56, 0, 0.2, 3.12, 9.86)
      for (let pane = -2; pane <= 2; pane++) {
        const across = pane * 1.87
        batch.panel(windowPane, along(0.19), 1.46, south + across, 1.78, 2.52, -side * Math.PI / 2)
        facade(color, 0.2, 0.84, across, 0.06, 0.15, 1.84)
        facade('#fef4bd', 0.24, 2.59, across, 0.04, 0.054, 1.68)
        if (pane !== 0) {
          batch.panel(signs, along(0.25), 1.62, south + across, 0.94, 1.13, -side * Math.PI / 2,
            uv(((pane + 4) % 4) * 200 + 1, 190, 198, 208))
        } else {
          facade('#c5d4d8', 0.28, 1.36, 0, 0.12, 0.91, 0.08)
        }
      }
      facade(color, 0.28, 3.55, 0, 0.63, 1.14, 9.96)
      batch.panel(signs, along(0.605), 3.55, south, 6.5, 1.12, -side * Math.PI / 2, uv(2, 2, 795, 178))
      facade(ink, 0.72, 2.96, 0, 1.54, 0.14, 9.94)
      facade(accent, 1.5, 2.97, 0, 0.035, 0.062, 9.95)
      if (index % 2 === 0) {
        for (let stripe = -8; stripe <= 8; stripe++) {
          facade(stripe % 2 === 0 ? color : '#fff3d4', 1.32, 2.84, stripe * 0.55, 0.51, 0.28, 0.55)
        }
      }
      const lamp = -4.52
      for (const up of [3.38, 6.18]) facade(ink, 0.9, up, lamp, 1.8, 0.105, 0.11)
      facade(ink, 1.12, 4.78, lamp, 1.14, 3.12, 0.28)
      for (const face of [-1, 1]) {
        batch.panel(signs, along(1.12), 4.78, south + lamp + face * 0.15, 1.07, 3.05, face === 1 ? 0 : Math.PI, uv(817, 1, 134, 396))
      }
    }
  }
}
