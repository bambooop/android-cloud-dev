import * as THREE from 'three'
import { Batch, random } from './batch'
import { shade } from './props'
import { avenues } from './layout'

const roll = random(71)

export function trees(scene: THREE.Scene, batch: Batch, detail: Batch) {
  const sites: [number, number, boolean][] = []
  for (const side of [-1, 1]) {
    for (const [index, south] of [-44, -33.7, -23.2, -15.9, 1, 10.2, 17.4, 25, 36, 44, 52].entries()) {
      if (side > 0 && (south === 25 || south === 17.4) || side < 0 && (south === -15.9 || south === -44)) continue
      sites.push([side * 6.13, south, (index + side) % 3 !== 0])
    }
    for (const center of [15, 51, 86]) for (const direction of [-1, 1]) {
      sites.push([center * side + direction * 3.5, -13.6, true], [center * side + direction * 3.5, -2.35, false])
    }
  }
  for (const east of avenues) if (east) {
    for (const [index, south] of [-46, -33, -20, 4, 16, 38, 51, 71].entries()) {
      sites.push([east + (index % 2 ? 6.08 : -6.08), south, index % 3 === 0])
    }
  }
  for (let east = -110; east < 114; east += 8) {
    if (Math.abs(east - 8) < 6 || [-88, -42, 20, 66, 94].some(kiosk => Math.abs(east - kiosk) < 6)) continue
    sites.push(east === 2 ? [0.7, -69.3, true] : [east, -67.7, true])
  }
  for (const [east, south, cherry] of sites) {
    const height = 4.67 + roll() * 0.63
    const palette = cherry ? ['#cd7898', '#fb9abb', '#ffc7da', '#ffdee3'] : ['#216644', '#488e41', '#77b53f', '#9ed34f']
    const plaza = south < -60
    const width = plaza ? 3.6 : 1.41, length = plaza ? 2.15 : 2.06
    batch.box('#455160', east, 0.134, south, width, 0.268, length)
    batch.box('#293a44', east, 0.269, south, width + 0.057, 0.073, length + 0.057)
    batch.box('#4e652f', east, 0.316, south, width - 0.22, 0.046, length - 0.22)
    for (const side of [-1, 1]) {
      batch.box('#888c8b', east, 0.333, south + side * (length / 2 - 0.046), width, 0.084, 0.112)
      batch.box('#888c8b', east + side * (width / 2 - 0.046), 0.333, south, 0.114, 0.084, length)
      for (let slat = -3; slat <= 3; slat++) detail.box('#2e4144', east + slat * 0.117, 0.355, south + side * 0.28, 0.068, 0.044, 0.266)
    }
    for (let shrub = 0; shrub < (plaza ? 24 : 9); shrub++) {
      const across = east + (roll() - 0.5) * (width - 0.61)
      const along = south + (shrub % 2 ? 1 : -1) * (0.53 + roll() * 0.22)
      detail.add('ball', shrub % 2 ? '#76ad42' : '#458645', across, 0.386, along, 0.235, 0.16, 0.211)
      for (let petal = 0; petal < 4; petal++) {
        const angle = petal * Math.PI / 2
        detail.add('ball', shrub % 3 ? '#ff94ad' : '#fff3cd', across + 0.048 * Math.sin(angle), 0.558, along + 0.048 * Math.cos(angle), 0.049, 0.037, 0.049)
      }
      detail.add('ball', '#ffb122', across, 0.586, along, 0.041, 0.034, 0.041)
    }
    batch.block(east, south, width, length, 0.609)
    batch.panel(shade, east - 1.4, 0.019, south + 1.33, 5.26, 6.05, 0, undefined, -Math.PI / 2)
    batch.pole('#604139', east, 1.44, south, 0.153, 2.88)
    batch.rod('#74493d', [east, 2.78, south], [east + 0.24, height + 0.37, south], 0.113)
    batch.add('crown', palette[1], east, height, south, 1.74, 1.61, 1.74)
    for (let branch = 0; branch < 8; branch++) {
      const angle = branch * 2.4, reach = branch < 5 ? 1.32 + roll() * 0.41 : 0.76
      const across = Math.cos(angle) * reach, along = Math.sin(angle) * reach
      const up = height - 0.55 + branch * 0.225 + roll() * 0.395
      const fork = [east + across * 0.51, up - 1.13, south + along * 0.51]
      batch.rod('#694038', [east, 2.13 + branch * 0.111, south], fork, 0.072)
      batch.rod('#704b39', fork, [east + across, up, south + along], 0.044)
      batch.add('crown', palette[branch < 3 ? 1 : 2], east + across, up, south + along, 1.13, 0.94, 1.12)
      for (let tip = 0; tip < 4; tip++) {
        const phase = tip * Math.PI / 2 + angle
        detail.add('crown', palette[(branch + tip) % 3 + 1], east + across + Math.sin(phase) * 0.76,
          up + roll() * 0.92 - 0.22, south + along + Math.cos(phase) * 0.76, 0.64, 0.56, 0.58)
      }
    }
  }
  const petals = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 6),
    new THREE.MeshBasicMaterial({ color: '#ffb6d0', side: THREE.DoubleSide }), 240)
  const seeds = Array.from({ length: petals.count }, () => [roll() * 24, roll() * 7, roll() * 28, roll()])
  const dummy = new THREE.Object3D()
  petals.frustumCulled = false
  scene.add(petals)
  return {
    density(level: number) {
      petals.count = level * 80
    },
    update(time: number, center: THREE.Vector3) {
      petals.visible = center.y < 8 && center.z > -78
      if (!petals.visible) return
      for (let index = 0; index < petals.count; index++) {
        const [east, up, south, rate] = seeds[index]
        dummy.position.set(THREE.MathUtils.euclideanModulo(east - center.x + time * 0.47, 24) + center.x - 12 + Math.sin(time + up),
          THREE.MathUtils.euclideanModulo(up - time * (0.45 + rate * 0.5), 7),
          THREE.MathUtils.euclideanModulo(south - center.z + time * 0.3, 28) + center.z - 14)
        dummy.rotation.set(time + east, time * 2 + up, south + time)
        dummy.scale.set(0.021, 0.032 + rate * 0.017, 1)
        dummy.updateMatrix()
        petals.setMatrixAt(index, dummy.matrix)
      }
      petals.instanceMatrix.needsUpdate = true
    },
  }
}
