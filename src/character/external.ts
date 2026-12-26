import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm'
import { gait, type Motion } from './gait'
import { jetpack } from './hero'
import { Part } from './model'

export interface Character {
  model: THREE.Group
  animate(motion: Motion): void
  dispose(): void
}

function driveVRM(vrm: VRM, scale: number, floor: number) {
  const bones = vrm.humanoid.normalizedHumanBones
  const hips = bones.hips.node, spine = bones.spine.node
  const chest = bones.chest?.node ?? spine
  const facing = vrm.meta.metaVersion === '0' ? -1 : 1
  const limbs = (['left', 'right'] as const).map(side => ({
    thigh: bones[`${side}UpperLeg`].node, shin: bones[`${side}LowerLeg`].node,
    shoe: bones[`${side}Foot`].node, arm: bones[`${side}UpperArm`].node, sleeve: bones[`${side}LowerArm`].node,
  }))
  const pose = gait(hips, limbs, scale, facing, floor)
  const mount = bones.upperChest?.node ?? chest
  const pack = new Part(mount, 0, -0.26 / scale, -0.025 * facing / scale)
  pack.rotation.y = vrm.scene.rotation.y
  pack.scale.setScalar(1 / scale)
  const flames = jetpack(pack)
  const casing = pack.finish(false)
  const expressions = vrm.expressionManager
  const blink = expressions?.getExpression('blink') ? ['blink'] : ['blinkLeft', 'blinkRight']
  let initialized = false
  return {
    animate(motion: Motion) {
      const { dt, time, flying } = motion
      const { lean, twist, idle } = pose(motion)
      const share = chest === spine ? 1 : 0.5
      spine.rotation.set(facing * lean * share, twist * 0.21 * share, -hips.rotation.z)
      if (chest !== spine) chest.rotation.set(facing * (lean * share + idle * 0.018), twist * 0.105, 0)
      bones.neck?.node.rotation.set(-facing * lean * 0.32, -twist * 0.045, 0)
      bones.head.node.rotation.set(facing * (idle * 0.021 - lean * 0.42), Math.sin(time * 1.32) * 0.043 - twist * 0.06, 0)
      const weight = 1 - THREE.MathUtils.smoothstep(Math.abs(time % 3.83 - 2.2), 0.018, 0.105)
      for (const name of blink) expressions?.setValue(name, weight)
      flames(time, flying)
      if (!initialized) {
        vrm.scene.updateWorldMatrix(true, true)
        vrm.springBoneManager?.reset()
        initialized = true
      }
      vrm.update(dt)
    },
    dispose() {
      casing.removeFromParent()
      casing.geometry.dispose()
    },
  }
}

export async function loadCharacter(file: File | string, progress: (percent: number) => void): Promise<Character> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.register(parser => new VRMLoaderPlugin(parser))
  const url = typeof file === 'string' ? file : URL.createObjectURL(file)
  let scene: THREE.Group | undefined
  try {
    const gltf = await loader.loadAsync(url, event => {
      const total = typeof file === 'string' ? event.total : file.size
      if (total) progress(Math.min(100, Math.round(event.loaded * 100 / total)))
    })
    const vrm = gltf.userData.vrm as VRM | undefined
    const model = gltf.scene
    scene = model
    if (vrm) VRMUtils.rotateVRM0(vrm)
    const bounds = new THREE.Box3().setFromObject(model, true)
    const height = bounds.max.y - bounds.min.y
    if (!Number.isFinite(height) || height <= 0 || (!vrm && /\.vrm$/i.test(typeof file === 'string' ? file : file.name))) {
      throw new Error('模型格式不正确')
    }
    const size = 1.78 / height
    model.scale.multiplyScalar(size)
    model.position.y -= bounds.min.y * size
    const rig = vrm && driveVRM(vrm, size, bounds.min.y)
    const mixer = !vrm && gltf.animations.length ? new THREE.AnimationMixer(model) : undefined
    mixer?.clipAction(gltf.animations[0]).play()
    return {
      model,
      animate(motion) {
        rig?.animate(motion)
        mixer?.update(motion.dt)
      },
      dispose() {
        rig?.dispose()
        mixer?.stopAllAction()
        mixer?.uncacheRoot(model)
        model.removeFromParent()
        VRMUtils.deepDispose(model)
      },
    }
  } catch (error) {
    if (scene) VRMUtils.deepDispose(scene)
    throw error
  } finally {
    if (typeof file !== 'string') URL.revokeObjectURL(url)
  }
}
