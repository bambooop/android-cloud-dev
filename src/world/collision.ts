import * as THREE from 'three'
import { coast, terrain } from './layout'

const radius = 0.44, height = 1.91, step = 0.18, margin = 0.35
const cell = (coordinate: number) => Math.floor(coordinate / 5)
const key = (column: number, row: number) => column * 1024 + row
const clamp = THREE.MathUtils.clamp

function separation(point: THREE.Vector3, box: THREE.Box3, offset: THREE.Vector2) {
  return offset.set(point.x - clamp(point.x, box.min.x, box.max.x),
    point.z - clamp(point.z, box.min.z, box.max.z)).length()
}

export function collision(obstacles: THREE.Box3[]) {
  const grid = new Map<number, THREE.Box3[]>()
  for (const box of obstacles) {
    for (let column = cell(box.min.x - 1); column <= cell(box.max.x + 1); column++) {
      for (let row = cell(box.min.z - 1); row <= cell(box.max.z + 1); row++) {
        const index = key(column, row)
        if (!grid.has(index)) grid.set(index, [])
        grid.get(index)!.push(box)
      }
    }
  }
  const empty: THREE.Box3[] = []
  const nearby = (point: THREE.Vector3) => grid.get(key(cell(point.x), cell(point.z))) ?? empty
  const offset = new THREE.Vector2()
  function move(point: THREE.Vector3, east: number, south: number) {
    const steps = Math.max(1, Math.ceil(Math.hypot(east, south) / 0.1))
    let distance = 0
    for (let index = 0; index < steps; index++) {
      const startX = point.x, startZ = point.z
      point.x += east / steps
      point.z += south / steps
      const boxes = nearby(point)
      for (let pass = 0; pass < 6; pass++) {
        let resolved = true
        for (const box of boxes) {
          if (box.max.y <= point.y + step || box.min.y >= point.y + height) continue
          const length = separation(point, box, offset)
          if (length >= radius - 1e-7) continue
          resolved = false
          if (length > 0) {
            offset.multiplyScalar((radius - length) / length)
            point.x += offset.x
            point.z += offset.y
          } else {
            const across = point.x - box.min.x < box.max.x - point.x ? box.min.x - radius : box.max.x + radius
            const along = point.z - box.min.z < box.max.z - point.z ? box.min.z - radius : box.max.z + radius
            if (Math.abs(across - point.x) < Math.abs(along - point.z)) point.x = across
            else point.z = along
          }
        }
        if (resolved) break
        if (pass === 5) { point.x = startX; point.z = startZ }
      }
      distance += Math.hypot(point.x - startX, point.z - startZ)
    }
    return distance
  }
  function limits(point: THREE.Vector3) {
    let floor = terrain(point.x, point.z), ceiling = 105
    for (const box of nearby(point)) {
      if (separation(point, box, offset) >= radius - 1e-7) continue
      if (box.max.y <= point.y + step) floor = Math.max(floor, box.max.y)
      else if (box.min.y >= point.y + height) ceiling = Math.min(ceiling, box.min.y - height)
    }
    return { floor, ceiling }
  }

  const ray = new THREE.Ray(), hit = new THREE.Vector3(), bounds = new THREE.Box3()
  const right = new THREE.Vector3(), up = new THREE.Vector3(), end = new THREE.Vector3()
  const probes = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]
  function cameraRange(aim: THREE.Vector3, direction: THREE.Vector3, range: number, camera: THREE.PerspectiveCamera) {
    end.copy(aim).addScaledVector(direction, range)
    const ground = Math.max(aim.z, end.z) < coast ? -2 : 0
    if (direction.y < 0) range = Math.min(range, (aim.y - ground - margin) / -direction.y)
    const half = camera.near * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    right.crossVectors(camera.up, direction).normalize()
    up.crossVectors(direction, right)
    ray.direction.copy(direction)
    for (let column = cell(Math.min(aim.x, end.x)); column <= cell(Math.max(aim.x, end.x)); column++) {
      for (let row = cell(Math.min(aim.z, end.z)); row <= cell(Math.max(aim.z, end.z)); row++) {
        for (const box of grid.get(key(column, row)) ?? empty) {
          bounds.copy(box).expandByScalar(margin)
          for (const [horizontal, vertical] of probes) {
            ray.origin.copy(aim).addScaledVector(right, half * camera.aspect * horizontal).addScaledVector(up, half * vertical)
            if (bounds.containsPoint(ray.origin)) {
              box.clampPoint(ray.origin, hit).sub(ray.origin)
              if (hit.dot(direction) > 0) range = Math.min(range, Math.max(0, hit.length() - margin))
              continue
            }
            if (ray.intersectBox(bounds, hit)) range = Math.min(range, hit.distanceTo(ray.origin))
          }
        }
      }
    }
    return Math.max(0, range)
  }
  return { move, limits, cameraRange }
}
