import * as THREE from 'three'
import { Batch, paint, random } from './batch'

const roll = random(71)

function canopy(bloom: boolean) {
  const colors = bloom ? ['#cb7297', '#ef90af', '#ffbed5', '#ffdde6', '#fff5fa']
    : ['#165641', '#278049', '#5ea83e', '#94c743', '#c9e775']
  return paint(512, 512, ctx => {
    for (let cluster = 0; cluster < 96; cluster++) {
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
        ctx.ellipse(east + Math.cos(phase) * size, down + offset, 4 + roll() * 8, 3 + roll() * 3.5, phase, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })
}

export function trees(scene: THREE.Scene, batch: Batch) {
  const leaves: THREE.InstancedMesh[] = []
  for (const bloom of [false, true]) {
    const map = canopy(bloom)
    const material = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.48, emissive: bloom ? '#6e414c' : '#183414' })
    const patches = new THREE.InstancedMesh(new THREE.PlaneGeometry(), material, 650)
    const shade = new THREE.MeshBasicMaterial({ map, color: '#232447', transparent: true, depthWrite: false, opacity: 0.22 })
    const transforms: THREE.Matrix4[][] = [[], [], []]
    const dummy = new THREE.Object3D()
    for (const side of [-1, 1]) {
      for (let tree = -2; tree <= 9; tree++) {
        if ((tree % 3 !== 0 && tree % 3 !== -1) !== bloom || tree === 3) continue
        const east = side * 6.13
        const south = (side < 0 ? 25 : 30) - tree * 9.6
        const height = 4.32 + roll() * 0.85
        batch.block(east, south, 1.22, 1.9, 0.38)
        batch.block(east, south, 0.43, 0.43, height)
        batch.box('#89969e', east, 0.13, south, 1.32, 0.26, 2.03)
        batch.box('#48523b', east, 0.255, south, 1.15, 0.05, 1.88)
        for (let shrub = 0; shrub < 12; shrub++) {
          const across = east + roll() - 0.5
          const along = south + roll() * 1.6 - 0.8
          batch.add('ball', shrub % 2 ? '#76ad42' : '#458645', across, 0.32, along, 0.26, 0.17, 0.28)
          batch.add('ball', shrub % 3 ? '#ffadbc' : '#fff7db', across, 0.48, along, 0.066, 0.052, 0.066)
        }
        batch.pole('#654748', east, 1.34, south, 0.144, 2.68)
        batch.rod('#604142', [east, 2.58, south], [east + 0.21, height + 0.38, south], 0.102)
        batch.panel(shade, east - 1.4, 0.022, south + 1.35, 5.7, 6.7, 0, undefined, -Math.PI / 2)
        for (let branch = 0; branch < 8; branch++) {
          const angle = branch * 2.4
          const spread = branch === 7 ? 0 : 1.52 * roll() + 0.47
          const tip = [east + Math.cos(angle) * spread, height + 1.35 - spread * 0.84 + roll() * 0.6, south + Math.sin(angle) * spread]
          const fork = [east + Math.cos(angle) * spread * 0.58, height * 0.68 + roll() * 0.67, south + Math.sin(angle) * spread * 0.58]
          batch.rod('#684848', [east, 2.1 + roll() * 0.65, south], fork, 0.065)
          batch.rod('#573b39', fork, tip, 0.048)
          for (let layer = 0; layer < 3; layer++) {
            dummy.position.fromArray(tip)
            dummy.rotation.set((roll() - 0.5) * 0.85, layer === 0 ? angle * 0.058 : angle + layer * 1.35, roll() * 0.62 - 0.31, 'YXZ')
            dummy.scale.set(2.45 + roll(), 2.1 + roll() * 0.87, 1)
            dummy.updateMatrix()
            transforms[layer].push(dummy.matrix.clone())
          }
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
      for (const mesh of leaves) mesh.count = mesh.userData.total * level / 3
      petals.count = level * 80
    },
    update(time: number, center: THREE.Vector3) {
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
