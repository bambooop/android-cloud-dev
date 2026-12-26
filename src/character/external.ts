import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm'

export async function loadCharacter(file: File, progress: (percent: number) => void) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.register(parser => new VRMLoaderPlugin(parser))
  const url = URL.createObjectURL(file)
  try {
    const gltf = await loader.loadAsync(url, event => progress(Math.round(event.loaded * 100 / file.size)))
    const vrm = gltf.userData.vrm as VRM | undefined
    const model = gltf.scene
    if (vrm) VRMUtils.rotateVRM0(vrm)
    const bounds = new THREE.Box3().setFromObject(model)
    const height = bounds.max.y - bounds.min.y
    if (!(height > 0) || (!vrm && /\.vrm$/i.test(file.name))) {
      VRMUtils.deepDispose(model)
      throw new Error('模型格式不正确')
    }
    const size = 1.78 / height
    model.scale.multiplyScalar(size)
    model.position.y -= bounds.min.y * size
    const mixer = new THREE.AnimationMixer(model)
    if (gltf.animations.length) mixer.clipAction(gltf.animations[0]).play()
    return {
      model,
      update(dt: number) { mixer.update(dt); vrm?.update(dt) },
      dispose() {
        mixer.stopAllAction()
        mixer.uncacheRoot(model)
        model.removeFromParent()
        VRMUtils.deepDispose(model)
      },
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
