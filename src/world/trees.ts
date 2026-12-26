import * as THREE from 'three'
import { Batch, paint, random } from './batch'
import { avenues } from './layout'

const roll = random(71)

function canopy(bloom: boolean) {
  const colors = bloom ? ['#cb7297', '#ef90af', '#ffbed5', '#ffdde6', '#fff5fa']
    : ['#165641', '#278049', '#5ea83e', '#94c743', '#c9e775']
  return paint(512, 512, ctx => {
    for (let cluster = 0; cluster < 136; cluster++) {
      const angle = roll() * Math.PI * 2
      const radius = Math.sqrt(roll()) * 181
      const east = 256 + Math.cos(angle) * radius
      const down = 256 + Math.sin(angle) * radius
      const shade = Math.floor(roll() * 1.91 + (440 - down) / 155)
      for (let leaf = 0; leaf < 74; leaf++) {
        const phase = roll() * Math.PI * 2
        const size = Math.sqrt(roll()) * 60
        const offset = Math.sin(phase) * size
        ctx.fillStyle = colors[THREE.MathUtils.clamp(Math.floor(shade - offset / 45 + roll()), 0, 4)]
        ctx.beginPath()
        ctx.ellipse(east + Math.cos(phase) * size, down + offset, 3 + roll() * 6, 2.4 + roll() * 3.3, phase, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })
}

export function trees(scene: THREE.Scene, batch: Batch, detail: Batch) {
  const sites: [number, number, boolean][] = []
  for (const side of [-1, 1]) {
    for (const [index, south] of [-44, -33.7, -23.2, -15.9, 1, 10.2, 17.4, 25, 36, 44, 52].entries()) {
      if (side > 0 && (south === 25 || south === 17.4) || side < 0 && south === -15.9) continue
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
  for (let east = -110; east < 114; east += 8) sites.push([east, -67.7, true])
  const leaves: THREE.InstancedMesh[] = []
  for (const bloom of [false, true]) {
    const map = canopy(bloom)
    const material = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.36, alphaToCoverage: true, emissive: bloom ? '#834858' : '#153512' })
    const patches = new THREE.InstancedMesh(new THREE.PlaneGeometry(), material, sites.length * 24)
    const shade = new THREE.MeshBasicMaterial({ map, color: '#232447', transparent: true, depthWrite: false, opacity: 0.22 })
    const transforms: THREE.Matrix4[][] = [[], [], []]
    const dummy = new THREE.Object3D()
    for (const [east, south, cherry] of sites) {
      if (cherry !== bloom) continue
      const height = 4.32 + roll() * 0.85
      batch.block(east, south, 1.22, 1.9, 0.38)
      batch.block(east, south, 0.43, 0.43, height)
      batch.box('#89969e', east, 0.13, south, 1.32, 0.26, 2.03)
      batch.box('#48523b', east, 0.255, south, 1.15, 0.05, 1.88)
      batch.box('#648c45', east, 0.318, south, 1.09, 0.15, 1.73)
      for (let shrub = 0; shrub < 10; shrub++) {
        const across = east + roll() - 0.5
        const along = south + roll() * 1.6 - 0.8
        detail.add('ball', shrub % 2 ? '#76ad42' : '#458645', across, 0.36, along, 0.26, 0.17, 0.28)
        detail.add('ball', shrub % 3 ? '#ffadbc' : '#fff7db', across, 0.52, along, 0.066, 0.052, 0.066)
      }
      batch.pole('#654748', east, 1.34, south, 0.144, 2.68)
      batch.rod('#604142', [east, 2.58, south], [east + 0.21, height + 0.38, south], 0.102)
      batch.panel(shade, east - 1.4, 0.022, south + 1.35, 5.7, 6.7, 0, undefined, -Math.PI / 2)
      const branches = Math.abs(east) < 10 ? 8 : 5
      for (let branch = 0; branch < branches; branch++) {
        const angle = branch * 2.4
        const spread = branch === branches - 1 ? 0 : 1.52 * roll() + 0.47
        const tip = [east + Math.cos(angle) * spread, height + 1.35 - spread * 0.84 + roll() * 0.6, south + Math.sin(angle) * spread]
        const fork = [east + Math.cos(angle) * spread * 0.58, height * 0.68 + roll() * 0.67, south + Math.sin(angle) * spread * 0.58]
        batch.rod('#684848', [east, 2.1 + roll() * 0.65, south], fork, 0.051)
        detail.rod('#573b39', fork, tip, 0.032)
        for (let layer = 0; layer < 3; layer++) {
          dummy.position.fromArray(tip)
          dummy.rotation.set(layer === 2 ? 1.28 : (roll() - 0.5) * 0.98, angle + layer * 1.35, roll() * 0.62 - 0.31, 'YXZ')
          dummy.scale.set(2.45 + roll(), 2.1 + roll() * 0.87, 1)
          dummy.updateMatrix()
          transforms[layer].push(dummy.matrix.clone())
        }
      }
    }
    const matrices = transforms.flat()
    patches.count = matrices.length
    matrices.forEach((matrix, index) => patches.setMatrixAt(index, matrix))
    patches.castShadow = true
    patches.userData.total = matrices.length
    leaves.push(patches)
    scene.add(patches)
  }
  const petals = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 6),
    new THREE.MeshBasicMaterial({ color: '#ffb6d0', side: THREE.DoubleSide }), 240)
  const seeds = Array.from({ length: petals.count }, () => [roll() * 24, roll() * 7, roll() * 28, roll()])
  const dummy = new THREE.Object3D()
  petals.frustumCulled = false
  scene.add(petals)
  return {
    density(level: number) {
      for (const mesh of leaves) mesh.count = Math.round(mesh.userData.total * level / 3)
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
