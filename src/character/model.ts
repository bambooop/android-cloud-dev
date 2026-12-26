import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paint } from '../world/batch'
import rim from '../shaders/rim.glsl?raw'

export const navy = '#202553', blue = '#364696', orange = '#ff870c', yellow = '#ffc039'
export const ivory = '#fffdf5', cyan = '#36f7ff', skin = '#ffdecf'
const gradientMap = new THREE.DataTexture(new Uint8Array([69, 69, 69, 95, 177, 194, 229, 249]), 8, 1, THREE.RedFormat)
gradientMap.needsUpdate = true
const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap })
toon.onBeforeCompile = shader => {
  shader.fragmentShader = rim + shader.fragmentShader.replace('#include <opaque_fragment>', `
    #if NUM_DIR_LIGHTS > 0
      outgoingLight += sunlightRim(normal, normalize(vViewPosition), directionalLights[0].direction, directionalLights[0].color);
      outgoingLight += diffuseColor.rgb * smoothstep(0.82, 0.96, diffuseColor.g - diffuseColor.r) * 1.45;
    #endif
    #include <opaque_fragment>`)
}
const outline = new THREE.MeshBasicMaterial({ color: '#141538', side: THREE.BackSide })
type Ring = [up: number, width: number, depth: number, center?: number, forward?: number]

function loft(rows: Ring[], segments: number) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  rows.forEach(([up, width, depth, center = 0, forward = 0], row) => {
    for (let col = 0; col <= segments; col++) {
      const angle = (col / segments - 0.5) * Math.PI * 2
      positions.push(center + width * Math.sin(angle), up, forward + depth * Math.cos(angle))
      uv.push(col / segments, (up - rows[0][0]) / (rows[rows.length - 1][0] - rows[0][0]))
      if (row > 0 && col > 0) {
        const end = row * (segments + 1) + col, start = end - segments - 2
        indices.push(start, start + 1, end, start, end, end - 1)
      }
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

export class Part extends THREE.Group {
  private pieces: THREE.BufferGeometry[] = []
  constructor(parent: THREE.Object3D, east = 0, up = 0, forward = 0) {
    super()
    this.position.set(east, up, forward)
    parent.add(this)
  }

  addPiece(color: string, geometry: THREE.BufferGeometry) {
    const rgb = new THREE.Color(color)
    const colors = new Float32Array(geometry.attributes.position.count * 3)
    for (let index = 0; index < colors.length; index += 3) rgb.toArray(colors, index)
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    this.pieces.push(geometry)
  }

  form(color: string, ...rows: Ring[]) {
    if (rows.length < 3) return this.addPiece(color, loft(rows, 16))
    const smooth: Ring[] = [rows[0]]
    for (let row = 1; row < rows.length - 1; row++) {
      for (const neighbor of [row - 1, row + 1]) {
        smooth.push(Array.from({ length: 5 }, (_, axis) =>
          (rows[row][axis] ?? 0) * 0.74 + (rows[neighbor][axis] ?? 0) * 0.26) as Ring)
      }
    }
    smooth.push(rows[rows.length - 1])
    this.addPiece(color, loft(smooth, 18))
  }

  strand(base: string, tip: string, ...rows: Ring[]) {
    this.form(base, ...rows)
    const { color, uv } = this.pieces[this.pieces.length - 1].attributes
    const root = new THREE.Color(base), end = new THREE.Color(tip), pigment = new THREE.Color()
    for (let index = 0; index < color.count; index++) {
      const ratio = uv.getY(index)
      pigment.lerpColors(end, root, THREE.MathUtils.smoothstep(ratio, 0.04, 0.79))
      pigment.g += 0.18 * Math.exp(-((ratio - 0.59) ** 2) * 170)
      color.setXYZ(index, pigment.r, pigment.g, pigment.b)
    }
  }

  ball(color: string, east: number, up: number, forward: number, width: number, height: number, depth: number, tilt = 0) {
    this.addPiece(color, new THREE.SphereGeometry(1, 18, 12).scale(width, height, depth).rotateZ(tilt).translate(east, up, forward))
  }

  box(color: string, east: number, up: number, forward: number, width: number, height: number, depth: number, tilt = 0) {
    this.addPiece(color, new THREE.BoxGeometry(width, height, depth).rotateZ(tilt).translate(east, up, forward))
  }

  finish(outlined = true) {
    const combined = mergeGeometries(this.pieces)
    this.pieces.forEach(piece => piece.dispose())
    this.pieces.length = 0
    const mesh = new THREE.Mesh(combined, toon)
    mesh.castShadow = true
    this.add(mesh)
    if (!outlined) return mesh
    const shell = combined.clone()
    const { position, normal } = shell.attributes
    const offset = new THREE.Vector3(), direction = new THREE.Vector3()
    for (let index = 0; index < position.count; index++) {
      offset.fromBufferAttribute(position, index).addScaledVector(direction.fromBufferAttribute(normal, index), 0.0031)
      position.setXYZ(index, offset.x, offset.y, offset.z)
    }
    const line = new THREE.Mesh(shell, outline)
    line.name = 'outline'
    this.add(line)
    return mesh
  }
}

function face() {
  const map = paint(1024, 512, ctx => {
    ctx.fillStyle = skin
    ctx.fillRect(0, 0, 1024, 512)
    ctx.translate(512, 256)
    function oval(fill: string | CanvasGradient, left: number, top: number, width: number, height: number) {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.ellipse(left, top, width, height, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    function line(path: string, width: number, fill: string) {
      ctx.strokeStyle = fill
      ctx.lineWidth = width
      ctx.lineCap = 'round'
      ctx.stroke(new Path2D(path))
    }
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      const blush = ctx.createRadialGradient(113, 94, 1, 113, 94, 55)
      blush.addColorStop(0, '#ff80868c')
      blush.addColorStop(1, '#ff818100')
      oval(blush, 113, 94, 57, 34)
      oval('#fffaf6', 76, 35, 43, 42)
      oval('#482638', 74, 32, 31, 46)
      const iris = ctx.createLinearGradient(0, 7, 0, 74)
      iris.addColorStop(0, '#652127')
      iris.addColorStop(0.56, '#eb751e')
      iris.addColorStop(1, '#ffed65')
      oval(iris, 74, 33, 27, 40)
      oval('#461c2b', 72, 20, 14, 30)
      oval('#ffffff', 58, 13, 10, 13)
      oval('#ffffff', 88, 52, 5, 6)
      line('M32 18 Q61 -31 117 3 L128 -7 M113 1 L122 29', 11, '#291b34')
      line('M44 -40 Q76 -69 114 -48', 7, '#372650')
      line('M97 71 L109 65', 3, '#66343e')
      ctx.restore()
    }
    line('M-4 80 L1 86', 3, '#dd8e7d')
    line('M-20 128 Q0 143 21 124', 4.5, '#8e4350')
  })
  const shape = loft([[-0.19, 0.002, 0.005, 0, 0.08], [-0.171, 0.063, 0.073, 0, 0.048],
    [-0.12, 0.127, 0.129, 0, 0.023], [-0.056, 0.161, 0.165], [0.04, 0.169, 0.168],
    [0.13, 0.14, 0.14], [0.19, 0.03, 0.03]], 48)
  return new THREE.Mesh(shape, new THREE.MeshToonMaterial({ map, gradientMap, emissive: '#432727' }))
}

export function makeHead(body: Part) {
  const head = new Part(body, 0, 0.655, 0.018)
  head.add(face())
  const ocean = '#153690', sapphire = '#225bce', aqua = '#18c4f6'
  head.ball(ocean, 0, 0.046, -0.047, 0.202, 0.195, 0.183)
  head.ball(sapphire, 0, 0.113, -0.004, 0.187, 0.134, 0.181)
  for (const side of [-1, 1]) {
    head.ball(skin, side * 0.16, -0.046, 0.009, 0.03, 0.052, 0.023)
    head.ball(navy, side * 0.189, -0.025, -0.036, 0.036, 0.073, 0.073)
    head.ball(cyan, side * 0.212, -0.024, -0.035, 0.022, 0.052, 0.052)
    head.ball(blue, side * 0.219, -0.021, -0.032, 0.019, 0.039, 0.038)
    head.addPiece(cyan, new THREE.TorusGeometry(0.043, 0.007, 6, 24).rotateY(Math.PI / 2).translate(side * 0.232, -0.024, -0.035))
    head.ball(navy, side * 0.196, 0.047, -0.035, 0.014, 0.081, 0.028, side * 0.25)
    head.box(yellow, side * 0.199, -0.116, -0.045, 0.014, 0.065, 0.016)
    for (let lock = 0; lock < 4; lock++) {
      const across = side * (0.17 - lock * 0.044)
      const back = -0.11 - lock * 0.028
      head.strand(lock % 2 ? sapphire : ocean, aqua, [-0.126 - lock * 0.021, 0.001, 0.001, across, back - 0.049],
        [-0.042, 0.046, 0.046, across, back], [0.061, 0.064, 0.045, across * 0.86, back],
        [0.203, 0.035, 0.054, across * 0.42, back * 0.43])
    }
    head.form(sapphire, [-0.129, 0.001, 0.001, side * 0.145, 0.105], [-0.056, 0.034, 0.035, side * 0.167, 0.081],
      [0.047, 0.048, 0.051, side * 0.167, 0.075], [0.142, 0.064, 0.05, side * 0.114, 0.085], [0.222, 0.02, 0.02, 0, 0.05])
  }
  for (let lock = -2; lock <= 2; lock++) {
    const across = lock * 0.067
    const depth = 0.17 - Math.abs(lock) * 0.022
    const tip = [-0.035, 0.022, -0.027, 0.047, -0.026][lock + 2]
    head.strand(lock % 2 ? ocean : sapphire, '#243ca8', [tip, 0.001, 0.001, across * 1.17 - 0.012, depth + 0.02],
      [0.07, 0.048, 0.027, across + 0.01, depth + 0.005], [0.139, 0.059, 0.038, across * 0.83 + 0.023, depth - 0.021],
      [0.202, 0.05, 0.029, across * 0.58, depth - 0.076], [0.24, 0.01, 0.01, 0, 0.025])
  }
  head.box(yellow, 0.142, 0.067, 0.161, 0.088, 0.018, 0.021, -0.33)
  head.box(ivory, 0.152, 0.037, 0.154, 0.064, 0.014, 0.018, -0.33)
  head.ball(orange, 0.109, 0.154, -0.155, 0.081, 0.079, 0.08)
  head.ball(yellow, 0.164, 0.145, -0.162, 0.061, 0.064, 0.062)
  head.form(sapphire, [0.2, 0.026, 0.021, -0.03], [0.252, 0.022, 0.019, 0.016],
    [0.315, 0.012, 0.014, 0.053], [0.343, 0.008, 0.009, 0.009], [0.326, 0.001, 0.001, -0.045])
  head.finish()
  const gloss = new Part(head)
  for (let lock = -2; lock <= 2; lock++) {
    const across = lock * 0.067
    const depth = 0.17 - Math.abs(lock) * 0.022
    gloss.ball('#55b8ff', across * 0.93 + 0.016, 0.112 - Math.abs(across) * 0.052, depth + 0.025, 0.024, 0.005, 0.005, -0.18)
  }
  gloss.finish(false)
  const tail = new Part(head, 0.094, 0.16, -0.132)
  tail.scale.set(0.9, 0.96, 0.91)
  for (let lock = -3; lock <= 3; lock++) {
    const shift = lock * 0.039
    const end = -0.399 + Math.abs(lock) * 0.057 + (lock % 2) * 0.027
    const curl = shift * 1.52 + 0.016
    tail.strand(lock % 2 ? '#185fcc' : '#163594', lock % 2 ? aqua : '#28fbff', [end, 0.002, 0.002, curl, -0.162],
      [end + 0.071, 0.031, 0.037, shift * 1.15, -0.109], [-0.093, 0.052, 0.064, shift * 1.08 + 0.03, -0.126],
      [0.017, 0.045, 0.074, shift + 0.035, -0.11], [0.104, 0.038, 0.045, shift * 0.54, -0.062], [0.077, 0.022, 0.026, 0, 0])
  }
  for (const side of [-1, 1]) {
    tail.form(yellow, [-0.17, 0.015, 0.008, side * 0.194, -0.113], [-0.064, 0.024, 0.016, side * 0.15, -0.059], [0.03, 0.021, 0.014, side * 0.047, 0])
  }
  tail.finish()
  return { head, tail }
}
