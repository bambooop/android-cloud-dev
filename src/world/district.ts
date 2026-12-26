import * as THREE from 'three'
import { Batch, halo, paint } from './batch'
import { avenues, crossStreets } from './layout'
import { hatchback } from './props'
import { clockTower } from './landmarks'

const metal = '#324457', wood = '#c58451'

function lamp(city: Batch, east: number, south: number, traffic = false) {
  city.pole(metal, east, 2.49, south, 0.077, 4.98)
  city.pole('#526379', east, 0.34, south, 0.15, 0.68)
  city.block(east, south, 0.25, 0.25, 5)
  city.add('glow', '#fff4d5', east, 4.9, south, 0.38, 0.48, 0.38)
  city.add('parasol', metal, east, 5.26, south, 0.44, 0.26, 0.44)
  city.panel(halo, east, 4.91, south, 3.6, 3.6, 0)
  city.panel(halo, east, 4.91, south, 3.6, 3.6, Math.PI / 2)
  if (!traffic) return
  city.box(metal, east, 3.68, south, 1.53, 0.6, 0.34)
  city.box(metal, east, 3.99, south, 1.59, 0.06, 0.69)
  for (const side of [-1, 1]) for (let light = -1; light <= 1; light++) {
    city.add('ball', ['#692531', '#765437', '#11ebac'][light + 1], east + light * 0.46, 3.68, south + side * 0.16, 0.18, 0.18, 0.073)
  }
  city.box(metal, east, 3.61, south, 0.34, 0.62, 1.52)
  for (const side of [-1, 1]) for (let light = -1; light <= 1; light++) {
    city.add('ball', ['#ff3e37', '#765437', '#205750'][light + 1], east + side * 0.16, 3.61, south + light * 0.46, 0.073, 0.18, 0.18)
  }
}

function bench(city: Batch, east: number, south: number) {
  city.block(east, south, 2.16, 0.7, 0.51)
  for (const side of [-1, 1]) {
    city.box(metal, east + side * 0.86, 0.21, south, 0.09, 0.42, 0.63)
    city.box(metal, east + side * 0.86, 0.63, south + 0.31, 0.068, 0.75, 0.065, 0.1)
  }
  for (let slat = -1; slat <= 1; slat++) {
    city.box(wood, east, 0.46, south + slat * 0.21, 2.28, 0.078, 0.185)
    city.box(wood, east, 0.771 + slat * 0.17, south + 0.302, 2.28, 0.144, 0.055)
  }
}

function cafe(city: Batch, detail: Batch, east: number, south: number, umbrella: string) {
  city.block(east, south, 1.05, 1.11, 0.81)
  city.pole(wood, east, 0.78, south, 0.576, 0.072)
  city.pole(metal, east, 0.39, south, 0.069, 0.78)
  city.pole(metal, east, 0.046, south, 0.32, 0.082)
  if (umbrella) {
    city.pole('#ece2d2', east, 1.63, south, 0.039, 1.72)
    city.add('parasol', umbrella, east, 2.47, south, 1.73, 0.69, 1.73)
    city.pole('#fff1ce', east, 2.092, south, 1.68, 0.094)
    city.block(east, south, 0.1, 0.1, 2.81)
  }
  for (const side of [-1, 1]) {
    const along = south + side * 0.96
    city.block(east, along, 0.45, 0.48, 0.51)
    city.pole(wood, east, 0.48, along, 0.26, 0.07)
    city.box(wood, east, 0.84, along + side * 0.21, 0.49, 0.21, 0.071)
    for (const leg of [-0.16, 0.16]) {
      city.pole(metal, east + leg, 0.41, along + side * 0.18, 0.023, 0.82)
      detail.pole(metal, east + leg, 0.24, along - side * 0.18, 0.023, 0.48)
    }
    detail.pole('#fff4dd', east + side * 0.28, 0.91, south, 0.065, 0.19)
    detail.pole('#643631', east + side * 0.28, 1.008, south, 0.052, 0.016)
  }
}

export function district(city: Batch, detail: Batch) {
  city.distant(() => clockTower(city))
  const menu = new THREE.MeshBasicMaterial({ map: paint(256, 384, ctx => {
    ctx.fillStyle = '#184347'
    ctx.fillRect(0, 0, 256, 384)
    ctx.strokeStyle = ctx.fillStyle = '#fff5cb'
    ctx.strokeRect(9, 9, 238, 366)
    ctx.font = 'italic bold 59px serif'
    ctx.fillText('Café', 55, 85)
    ctx.font = 'bold 26px sans-serif'
    for (const [index, text] of ['海盐拿铁   18', '樱花汽水   16', '甜橙冰茶   12', '奶油松饼   21'].entries()) ctx.fillText(text, 34, 157 + index * 52)
  }) })
  for (const east of avenues) {
    for (const south of [...crossStreets, ...(Math.abs(east) >= 33 ? [27] : [])]) {
      for (const side of [-1, 1]) lamp(city, east + side * 5.86, south + side * 5.12, true)
    }
    if (!east) continue
    for (const south of [-37, 13, 47]) {
      const side = Math.sign(east)
      lamp(city, east + side * 5.94, south)
      hatchback(city, detail, east - side * 3.54, south - 3, south < 0 ? '#f69948' : south > 20 ? '#67afe6' : '#db4759')
    }
  }
  for (const side of [-1, 1]) {
    for (const center of [17, 51, 86]) {
      const east = side * center
      bench(city, east, -2.94)
      bench(city, east, -13.27)
      hatchback(city, detail, east, -8 + side * 3, side > 0 ? '#f85e58' : '#45bac0', side * Math.PI / 2)
      if (center !== 17) {
        for (const south of [-49.9, 21.7, 32.13, 56.44, 70]) bench(city, east, south)
      }
    }
    for (const south of [-33, 12, 35, 51]) {
      const east = side * 9.91
      cafe(city, detail, east, south, '')
      for (const face of [-1, 1]) {
        city.box(wood, east, 0.53, south + 1.95 + face * 0.127, 0.69, 1.07, 0.085, -face * 0.231)
        city.panel(menu, east, 0.54, south + 1.95 + face * 0.177, 0.61, 0.91, face > 0 ? 0 : Math.PI, undefined, -0.231)
      }
      city.box(metal, east, 1.063, south + 1.95, 0.743, 0.062, 0.093)
      if (south === 35 || south === -33) continue
      for (let bin = 0; bin < 3; bin++) {
        const along = south - 1.99 - bin * 0.52
        city.box('#8ca1ab', east, 0.43, along, 0.51, 0.86, 0.48)
        city.box(['#2c81b7', '#479577', '#b96c57'][bin], east, 0.91, along, 0.54, 0.14, 0.5)
        city.box(metal, east - side * 0.261, 0.728, along, 0.039, 0.12, 0.32)
        city.block(east, along, 0.51, 0.51, 0.98)
      }
    }
  }
  for (let east = -108; east <= 108; east += 12) {
    city.pole(metal, east, 2.67, -73.81, 0.082, 5.34)
    city.pole('#223342', east, 0.349, -73.81, 0.158, 0.698)
    city.rod(metal, [east, 4.38, -73.81], [east, 5.22, -72.52], 0.049)
    city.box(metal, east, 5.25, -72.51, 0.217, 0.18, 2.67)
    city.add('glow', '#fff6db', east, 5.14, -71.91, 0.187, 0.051, 1.26)
    bench(city, east + 3, east === 0 ? -72.35 : -71)
    if (east % 24 === 0 && east !== 0) {
      for (let step = 0; step < 3; step++) {
        const height = 0.166 * (step + 1), south = -70 + step * 0.62
        city.box('#e9dbcc', east - 5, height / 2, south, 7.3, height, 0.62)
        city.block(east - 5, south, 7.3, 0.62, height)
      }
    }
  }
  for (const east of [-88, -42, 20, 66, 94]) {
    city.box('#c49762', east, 1.18, -65.7, 4.3, 2.36, 2.05)
    city.box('#217275', east, 2.52, -65.7, 5, 0.33, 2.74)
    city.block(east, -65.7, 4.4, 2.19, 2.36)
    for (const side of [-1, 1]) {
      city.box(metal, east, 1.64, -65.7 + side * 1.035, 3.76, 1.22, 0.038)
      city.box('#ffe2ab', east, 1.08, -65.7 + side * 1.13, 3.94, 0.13, 0.54)
      city.panel(menu, east, 1.68, -65.7 + side * 1.064, 0.83, 1.08, side > 0 ? 0 : Math.PI)
      cafe(city, detail, east + side * 4.3, -66.3, side > 0 ? '#f46951' : '#18aab0')
    }
  }
}

export function fountain(scene: THREE.Scene, city: Batch) {
  const east = 8, south = -68.22
  city.local(east, south, 0, () => {
    for (const [radius, up, thickness, color] of [[4.92, 0.016, 0.032, '#35565b'], [4.78, 0.033, 0.025, '#b8af98'],
      [4.19, 0.052, 0.018, '#69aaa6'], [3.84, 0.183, 0.262, '#66747b'], [3.88, 0.332, 0.074, '#d6a959'],
      [3.89, 0.418, 0.131, '#f2e6cd'], [3.54, 0.483, 0.028, '#4fc6d7'], [0.62, 0.73, 0.49, '#e5d7b6'],
      [0.86, 0.971, 0.14, '#f6eed5'], [0.34, 1.186, 0.32, '#587b86']] as const) {
      city.add('tire', color, 0, up, 0, radius, thickness, radius)
    }
    for (let tile = 0; tile < 48; tile++) {
      const angle = tile * Math.PI / 24
      city.add('box', tile % 2 ? '#f6e8d6' : '#f1e1c8', Math.sin(angle) * 3.73, 0.531, Math.cos(angle) * 3.73,
        0.489, 0.173, 0.549, new THREE.Euler(0, angle, 0))
    }
  })
  const water = new THREE.MeshPhongMaterial({ color: '#bfffff', emissive: '#336d8c', transparent: true,
    opacity: 0.78, depthWrite: false, shininess: 86, specular: '#ffffff' })
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), water, 384)
  const ripples = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.039, 4, 22), water, 24)
  spray.frustumCulled = ripples.frustumCulled = false
  scene.add(spray, ripples)
  const dummy = new THREE.Object3D()
  return (time: number, position: THREE.Vector3, density: number) => {
    spray.visible = ripples.visible = (position.x - east) ** 2 + (position.z - south) ** 2 + position.y ** 2 < (32 + 22 * density) ** 2
    if (!spray.visible) return
    const count = 4 + 4 * density, drops = 12 + 4 * density
    spray.count = count * drops
    ripples.count = count
    for (let jet = 0; jet < count; jet++) {
      const angle = jet * Math.PI * 2 / count
      const phase = (time * 0.88 + jet * 0.34) % 1
      const length = jet % 2 ? 2.45 : 1.72
      const arc = jet % 2 ? 3.44 : 5.95
      const across = Math.sin(angle), along = Math.cos(angle)
      for (let drop = 0; drop < drops; drop++) {
        const ratio = (drop + (phase * drops) % 1) / drops
        const radius = 0.19 + length * ratio
        const up = 1.356 - 0.856 * ratio + ratio * (1 - ratio) * arc
        dummy.position.set(east + across * radius, up, south + along * radius)
        dummy.rotation.set(0, angle, 0)
        dummy.rotateX(Math.atan2(length, arc * (1 - 2 * ratio) - 0.856))
        dummy.scale.set(0.046, 0.182 - 0.112 * ratio, 0.045)
        dummy.updateMatrix()
        spray.setMatrixAt(jet * drops + drop, dummy.matrix)
      }
      dummy.position.set(east + across * (length + 0.19), 0.518, south + along * (length + 0.19))
      dummy.rotation.set(Math.PI / 2, 0, 0)
      dummy.scale.setScalar(0.08 + phase * 0.63)
      dummy.updateMatrix()
      ripples.setMatrixAt(jet, dummy.matrix)
    }
    spray.instanceMatrix.needsUpdate = ripples.instanceMatrix.needsUpdate = true
  }
}
