import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function random(seed: number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

export function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

type Instance = { matrix: THREE.Matrix4, color: THREE.Color, span: number }
function profile(points: number[][], thickness: number, radius: number) {
  const shape = new THREE.Shape(points.map(([along, up]) => new THREE.Vector2(along, up)))
  return new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelThickness: radius, bevelSize: radius,
    bevelSegments: 3 }).translate(0, 0, -thickness / 2).rotateY(-Math.PI / 2)
}
const shapes = {
  box: new THREE.BoxGeometry(),
  post: new THREE.CylinderGeometry(1, 1, 1, 10),
  ball: new THREE.SphereGeometry(1, 9, 6),
  ring: new THREE.TorusGeometry(1, 0.075, 5, 20),
  arch: new THREE.TorusGeometry(1, 0.11, 6, 18, Math.PI),
  tire: new THREE.CylinderGeometry(1, 1, 1, 24),
  parasol: new THREE.ConeGeometry(1, 1, 12),
  glow: new THREE.BoxGeometry(),
  lens: new THREE.SphereGeometry(1, 12, 8),
  stripe: new THREE.CylinderGeometry(1, 1, 1, 32, 1, true),
  chassis: profile([[-1.88, 0.31], [-1.84, 0.83], [0.98, 0.85], [1.71, 0.73], [1.9, 0.58], [1.86, 0.31]], 1.57, 0.105),
  cabin: profile([[-1.78, 0.91], [-1.56, 1.35], [-1.34, 1.43], [0.35, 1.43], [0.57, 1.38], [1.13, 0.92]], 1.46, 0.067),
}

const stripes = paint(256, 512, ctx => {
  ctx.fillStyle = '#181e2a'
  ctx.fillRect(0, 0, 256, 512)
  ctx.fillStyle = '#ffcb23'
  ctx.transform(1, 0.5, 0, 1, 0, 0)
  for (let top = -128; top < 512; top += 128) ctx.fillRect(0, top, 256, 63)
})
const lamps = new THREE.MeshLambertMaterial()
const materials: Partial<Record<keyof typeof shapes, THREE.Material>> = {
  stripe: new THREE.MeshPhongMaterial({ map: stripes, shininess: 25 }),
  chassis: new THREE.MeshPhongMaterial({ specular: '#626877', shininess: 24 }),
  cabin: new THREE.MeshPhongMaterial({ specular: '#a4d8ff', shininess: 13 }),
  lens: new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.44, depthWrite: false, shininess: 35 }),
  glow: lamps,
}
export const halo = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide, toneMapped: false, map: paint(128, 128, ctx => {
    const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    glow.addColorStop(0, '#fff3baef')
    glow.addColorStop(0.27, '#ffb55876')
    glow.addColorStop(1, '#ff754000')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 128, 128)
  }) })
halo.forceSinglePass = true
export function lighting(evening: boolean, density: number) {
  lamps.emissive.set(evening ? '#ffb051' : '#231e12').multiplyScalar(evening ? 3 : 1)
  halo.visible = density > 1
  halo.opacity = evening ? 0.42 + density * 0.13 : 0.055
}

export class Batch {
  private parts = new Map<keyof typeof shapes, Instance[]>()
  private decals = new Map<THREE.Material, THREE.BufferGeometry[]>()
  readonly obstacles: THREE.Box3[] = []
  private frame?: THREE.Matrix4
  private streams: ((position: THREE.Vector3, distance: number) => void)[] = []
  private last = new THREE.Vector3(Infinity, Infinity, Infinity)
  private radius = 0

  local(east: number, south: number, angle: number, draw: () => void) {
    this.frame = new THREE.Matrix4().makeRotationY(angle).setPosition(east, 0, south)
    draw()
    this.frame = undefined
  }

  add(shape: keyof typeof shapes, color: string, east: number, up: number, south: number,
    width: number, height: number, depth: number, rotation = new THREE.Euler()) {
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(east, up, south),
      new THREE.Quaternion().setFromEuler(rotation), new THREE.Vector3(width, height, depth))
    if (this.frame) matrix.premultiply(this.frame)
    if (!this.parts.has(shape)) this.parts.set(shape, [])
    this.parts.get(shape)!.push({ matrix, color: new THREE.Color(color), span: Math.max(width, height, depth) })
  }

  box(color: string, east: number, up: number, south: number, width: number, height: number, depth: number, tilt = 0) {
    this.add('box', color, east, up, south, width, height, depth, new THREE.Euler(tilt, 0, 0))
  }

  pole(color: string, east: number, up: number, south: number, radius: number, height: number) {
    this.add('post', color, east, up, south, radius, height, radius)
  }

  rod(color: string, from: number[], to: number[], radius: number) {
    const start = new THREE.Vector3().fromArray(from)
    const vector = new THREE.Vector3().fromArray(to).sub(start)
    const mid = start.addScaledVector(vector, 0.5)
    const length = vector.length()
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vector.normalize())
    this.add('post', color, mid.x, mid.y, mid.z, radius, length, radius, new THREE.Euler().setFromQuaternion(turn))
  }

  panel(material: THREE.Material, east: number, up: number, south: number, width: number, height: number,
    yaw: number, rect = [0, 0, 1, 1], pitch = 0) {
    const plane = new THREE.PlaneGeometry(width, height)
    const uv = plane.attributes.uv
    for (let index = 0; index < uv.count; index++) {
      uv.setXY(index, rect[0] + uv.getX(index) * rect[2], 1 - rect[1] - (1 - uv.getY(index)) * rect[3])
    }
    plane.rotateX(pitch).rotateY(yaw).translate(east, up, south)
    if (this.frame) plane.applyMatrix4(this.frame)
    if (!this.decals.has(material)) this.decals.set(material, [])
    this.decals.get(material)!.push(plane)
  }

  block(east: number, south: number, width: number, depth: number, height: number, bottom = 0) {
    const bounds = new THREE.Box3(new THREE.Vector3(east - width / 2, bottom, south - depth / 2),
      new THREE.Vector3(east + width / 2, height, south + depth / 2))
    this.obstacles.push(this.frame ? bounds.applyMatrix4(this.frame) : bounds)
  }

  update(position: THREE.Vector3, distance: number) {
    if (this.radius === distance && this.last.distanceToSquared(position) < 25) return
    this.radius = distance
    this.last.copy(position)
    for (const stream of this.streams) stream(position, distance)
  }

  flush(scene: THREE.Scene, local = false) {
    const material = new THREE.MeshLambertMaterial()
    this.parts.forEach((parts, shape) => {
      const mesh = new THREE.InstancedMesh(shapes[shape], materials[shape] ?? material, parts.length)
      const structural = shape === 'chassis' || shape === 'cabin' || shape === 'glow' || shape === 'parasol'
      this.streams.push((focus, radius) => {
        let count = 0
        for (const { matrix, color, span } of parts) {
          const coords = matrix.elements
          const reach = local ? radius : span > 1.45 || structural ? Infinity : span < 0.9 ? radius : radius * 1.45
          if ((coords[12] - focus.x) ** 2 + (coords[14] - focus.z) ** 2 > reach ** 2) continue
          mesh.setMatrixAt(count, matrix)
          mesh.setColorAt(count++, color)
        }
        mesh.count = count
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      })
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = !local && shape !== 'lens' && shape !== 'glow'
      scene.add(mesh)
    })
    this.decals.forEach((planes, surface) => {
      const mesh = new THREE.Mesh(mergeGeometries(planes), surface)
      mesh.receiveShadow = !local
      scene.add(mesh)
      planes.forEach(plane => plane.dispose())
    })
    this.parts.clear()
    this.decals.clear()
  }
}
