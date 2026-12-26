import * as THREE from 'three'
import vertexShader from '../shaders/sky.vert?raw'
import fragmentShader from '../shaders/sky.frag?raw'
import { random } from './batch'

export function atmosphere(scene: THREE.Scene) {
  const roll = random(414)
  const noise = new THREE.DataTexture(Uint8Array.from({ length: 256 * 256 }, () => roll() * 256), 256, 256, THREE.RedFormat)
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping
  noise.magFilter = noise.minFilter = THREE.LinearFilter
  noise.needsUpdate = true
  const uniforms = { evening: { value: 0 }, clockTime: { value: 0 }, grain: { value: noise } }
  const sky = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.RawShaderMaterial({
    vertexShader, fragmentShader, uniforms, side: THREE.BackSide, depthWrite: false,
  }))
  sky.renderOrder = 100
  const sun = new THREE.DirectionalLight()
  const fill = new THREE.HemisphereLight()
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 120 })
  sun.shadow.normalBias = 0.024
  sun.shadow.bias = -0.00024
  sun.shadow.radius = 2
  scene.add(sky, sun, sun.target, fill)
  const fog = new THREE.Fog('#c6e3fa', 24, 200)
  scene.fog = fog
  const direction = new THREE.Vector3()
  function light(sunset: boolean) {
    uniforms.evening.value = Number(sunset)
    sun.color.set(sunset ? '#ffae68' : '#fff3df')
    sun.intensity = sunset ? 3.1 : 2.25
    fill.color.set(sunset ? '#ffdbeb' : '#d9e6ff')
    fill.groundColor.set(sunset ? '#9974a3' : '#c1c8ea')
    fill.intensity = sunset ? 1.6 : 2.18
    fog.color.set(sunset ? '#ffb797' : '#c6e3fa')
    direction.set(...(sunset ? [14, 21, -52] : [26, 50, -20]) as [number, number, number])
  }
  light(false)
  return {
    light, sun, fog,
    update(camera: THREE.Camera, focus: THREE.Vector3, time: number) {
      sky.position.copy(camera.position)
      uniforms.clockTime.value = time
      sun.target.position.copy(focus)
      sun.position.copy(focus).add(direction)
    },
  }
}
