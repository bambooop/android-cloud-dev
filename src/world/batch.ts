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

type Instance = { matrix: THREE.Matrix4, color: THREE.Color }
const shapes = {
  box: new THREE.BoxGeometry(),
  post: new THREE.CylinderGeometry(1, 1, 1, 10),
  ball: new THREE.SphereGeometry(1, 10, 7),
  ring: new THREE.TorusGeometry(1, 0.075, 6, 24),
}

export class Batch {
  private parts = new Map<keyof typeof shapes, Instance[]>()
  private decals = new Map<THREE.Material, THREE.BufferGeometry[]>()
  readonly obstacles: THREE.Box3[] = []

  add(shape: keyof typeof shapes, color: string, east: number, up: number, south: number,
    width: number, height: number, depth: number, rotation = new THREE.Euler()) {
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(east, up, south),
      new THREE.Quaternion().setFromEuler(rotation), new THREE.Vector3(width, height, depth))
    if (!this.parts.has(shape)) this.parts.set(shape, [])
    this.parts.get(shape)!.push({ matrix, color: new THREE.Color(color) })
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
    if (!this.decals.has(material)) this.decals.set(material, [])
    this.decals.get(material)!.push(plane)
  }

  block(east: number, south: number, width: number, depth: number, height: number, bottom = 0) {
    this.obstacles.push(new THREE.Box3(new THREE.Vector3(east - width / 2, bottom, south - depth / 2),
      new THREE.Vector3(east + width / 2, height, south + depth / 2)))
  }

  flush(scene: THREE.Scene, shadows = true) {
    const material = new THREE.MeshLambertMaterial()
    this.parts.forEach((parts, shape) => {
      const mesh = new THREE.InstancedMesh(shapes[shape], material, parts.length)
      parts.forEach(({ matrix, color }, index) => {
        mesh.setMatrixAt(index, matrix)
        mesh.setColorAt(index, color)
      })
      mesh.castShadow = mesh.receiveShadow = shadows
      scene.add(mesh)
    })
    this.decals.forEach((planes, surface) => {
      const mesh = new THREE.Mesh(mergeGeometries(planes), surface)
      mesh.receiveShadow = shadows
      scene.add(mesh)
      planes.forEach(plane => plane.dispose())
    })
    this.parts.clear()
    this.decals.clear()
  }
}
