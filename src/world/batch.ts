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

type Instance = { matrix: THREE.Matrix4, color: THREE.Color, span: number, landmark: boolean }
function profile(points: number[][], thickness: number, radius: number) {
  const shape = new THREE.Shape(points.map(([along, up]) => new THREE.Vector2(along, up)))
  return new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelThickness: radius, bevelSize: radius,
    bevelSegments: 3 }).translate(0, 0, -thickness / 2).rotateY(-Math.PI / 2)
}
const shapes = {
  box: new THREE.BoxGeometry(),
  post: new THREE.CylinderGeometry(1, 1, 1, 8),
  ball: new THREE.SphereGeometry(1, 8, 5),
  crown: new THREE.IcosahedronGeometry(1, 1),
  glass: new THREE.BoxGeometry(),
  curb: profile([[-0.48, -0.12], [0.48, -0.12], [0.48, -0.013], [-0.48, -0.013]], 0.15, 0.013),
  ring: new THREE.TorusGeometry(1, 0.075, 4, 18),
  arch: new THREE.TorusGeometry(1, 0.11, 6, 18, Math.PI),
  tire: new THREE.CylinderGeometry(1, 1, 1, 24),
  parasol: new THREE.ConeGeometry(1, 1, 12),
  glow: new THREE.BoxGeometry(),
  lens: new THREE.SphereGeometry(1, 12, 8),
  stripe: new THREE.CylinderGeometry(1, 1, 1, 32, 1, true),
  chassis: profile([[-1.88, 0.31], [-1.84, 0.83], [0.98, 0.85], [1.71, 0.73], [1.9, 0.58], [1.86, 0.31]], 1.57, 0.105),
  cabin: profile([[-1.78, 0.91], [-1.56, 1.35], [-1.34, 1.43], [0.35, 1.43], [0.57, 1.38], [1.13, 0.92]], 1.46, 0.067),
}

const foliage = shapes.crown.attributes.position
const leafTones = paint(512, 512, ctx => {
  const roll = random(350)
  ctx.fillStyle = '#d1d1d1'
  ctx.fillRect(0, 0, 512, 512)
  for (let patch = 0; patch < 270; patch++) {
    const east = roll() * 512, up = roll() * 512, light = 52 + roll() * 28
    for (let leaf = 0; leaf < 27; leaf++) {
      const direction = roll() * Math.PI * 2, length = roll() * 31
      ctx.fillStyle = `hsl(80 4% ${light + roll() * 25}%)`
      ctx.beginPath()
      ctx.ellipse(east + Math.cos(direction) * length, up + Math.sin(direction) * length, 2.5 + roll() * 4.5, 2.8, direction, 0, Math.PI * 2)
      ctx.fill()
    }
  }
})
leafTones.wrapS = THREE.RepeatWrapping
leafTones.repeat.x = 2
const tones = new Float32Array(foliage.count * 3)
for (let index = 0; index < foliage.count; index++) {
  const tone = 1.2 + foliage.getY(index) * 0.49
  tones.set([tone, tone, tone * 0.96], index * 3)
}
shapes.crown.setAttribute('color', new THREE.BufferAttribute(tones, 3))
for (const geometry of Object.values(shapes)) geometry.computeBoundingBox()

const stripes = paint(256, 512, ctx => {
  ctx.fillStyle = '#181e2a'
  ctx.fillRect(0, 0, 256, 512)
  ctx.fillStyle = '#ffcb23'
  ctx.transform(1, 0.5, 0, 1, 0, 0)
  for (let top = -128; top < 512; top += 128) ctx.fillRect(0, top, 256, 63)
})
const lamps = new THREE.MeshLambertMaterial()
const materials: Partial<Record<keyof typeof shapes, THREE.Material>> = {
  glass: new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.22, specular: '#d3faff', shininess: 56, depthWrite: false }),
  crown: new THREE.MeshLambertMaterial({ vertexColors: true, map: leafTones }),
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
  solid = false
  private landmark = false
  private parts = new Map<keyof typeof shapes, Instance[]>()
  private decals = new Map<THREE.Material, THREE.BufferGeometry[]>()
  readonly obstacles: THREE.Box3[] = []
  private frame?: THREE.Matrix4
  private streams: ((position: THREE.Vector3, distance: number) => void)[] = []
  private last = new THREE.Vector3(Infinity, Infinity, Infinity)
  private lastView = new THREE.Quaternion()
  private aspect = 0
  private frustum = new THREE.Frustum()
  private clip = new THREE.Matrix4()
  private radius = 0

  distant(draw: () => void) {
    this.landmark = true
    draw()
    this.landmark = false
  }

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
    if (this.solid) {
      const bounds = shapes[shape].boundingBox!.clone().applyMatrix4(matrix)
      if ((shape === 'crown' || shape === 'tire') && width > 1 && depth === width && !rotation.x && !rotation.z) {
        const [east, , south] = matrix.elements.slice(12)
        const slices = Math.ceil(width * 3)
        for (let slice = -slices; slice < slices; slice++) {
          const nearest = Math.min(Math.abs(slice), Math.abs(slice + 1)) / slices
          const half = width * Math.sqrt(1 - nearest ** 2)
          this.obstacles.push(new THREE.Box3(new THREE.Vector3(east - half, bounds.min.y, south + slice * width / slices),
            new THREE.Vector3(east + half, bounds.max.y, south + (slice + 1) * width / slices)))
        }
      } else this.obstacles.push(bounds)
    }
    if (!this.parts.has(shape)) this.parts.set(shape, [])
    this.parts.get(shape)!.push({ matrix, color: new THREE.Color(color), span: Math.max(width, height, depth), landmark: this.landmark })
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
    const solid = this.solid
    if (solid && length > 1 && Math.max(Math.abs(vector.x), Math.abs(vector.y), Math.abs(vector.z)) < 0.999) {
      this.solid = false
      const parts = Math.ceil(length / 0.65)
      const step = vector.multiplyScalar(length / parts)
      for (let index = 0; index < parts; index++) {
        const center = mid.clone().addScaledVector(step, index - parts / 2 + 0.5)
        const half = Math.abs(step.y) / 2 + radius
        this.block(center.x, center.z, Math.abs(step.x) + 2 * radius, Math.abs(step.z) + 2 * radius, center.y + half, center.y - half)
      }
    }
    this.add('post', color, mid.x, mid.y, mid.z, radius, length, radius, new THREE.Euler().setFromQuaternion(turn))
    this.solid = solid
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

  update(position: THREE.Vector3, distance: number, camera: THREE.PerspectiveCamera) {
    if (this.radius === distance && this.last.distanceToSquared(position) < 9 && this.aspect === camera.aspect &&
        Math.abs(camera.quaternion.dot(this.lastView)) > 0.998) return
    this.radius = distance
    this.aspect = camera.aspect
    this.lastView.copy(camera.quaternion)
    this.last.copy(position)
    camera.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const stream of this.streams) stream(position, distance)
  }

  flush(scene: THREE.Scene, local = false) {
    const material = new THREE.MeshLambertMaterial()
    this.parts.forEach((parts, shape) => {
      const mesh = new THREE.InstancedMesh(shapes[shape], materials[shape] ?? material, parts.length)
      const structural = shape === 'chassis' || shape === 'cabin' || shape === 'parasol'
      const bins = new Map<number, { center: THREE.Vector3, size: number, items: Instance[] }>()
      for (const part of parts) {
        const coords = part.matrix.elements
        const column = Math.floor(coords[12] / 12), layer = Math.floor(coords[13] / 12), row = Math.floor(coords[14] / 12)
        const key = column * 65536 + layer * 256 + row
        if (!bins.has(key)) bins.set(key, { center: new THREE.Vector3(column * 12 + 6, layer * 12 + 6, row * 12 + 6), size: 0, items: [] })
        const bin = bins.get(key)!
        bin.items.push(part)
        bin.size = Math.max(bin.size, part.span)
      }
      const sphere = new THREE.Sphere()
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      this.streams.push((focus, radius) => {
        let count = 0
        for (const { center, size, items } of bins.values()) {
          const distance = center.distanceTo(focus)
          if (local && distance > radius + size + 11) continue
          sphere.set(center, 16 + size + distance * 0.15)
          const shadow = mesh.castShadow && radius > 37 && Math.hypot(center.x - focus.x, center.z - focus.z) < 57 + size
          if (!shadow && !this.frustum.intersectsSphere(sphere)) continue
          for (const { matrix, color, span, landmark } of items) {
            const coords = matrix.elements
            const main = landmark || span > 3 || structural || shape === 'crown' && span > 1.5
            const reach = local ? radius + span : main ? radius * 3.9 + span : radius * (span < 0.9 ? 0.82 : 1.27)
            const vertical = local ? coords[13] - focus.y : 0
            if ((coords[12] - focus.x) ** 2 + (coords[14] - focus.z) ** 2 + vertical ** 2 > reach ** 2) continue
            mesh.setMatrixAt(count, matrix)
            mesh.setColorAt(count++, color)
          }
        }
        mesh.count = count
        mesh.visible = count > 0
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0, count * 16)
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) {
          mesh.instanceColor.clearUpdateRanges()
          mesh.instanceColor.addUpdateRange(0, count * 3)
          mesh.instanceColor.needsUpdate = true
        }
      })
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = !local && shape !== 'lens' && shape !== 'glow' && shape !== 'glass'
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
