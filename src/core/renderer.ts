import * as THREE from 'three'

export const presets = {
  low: { dpr: 1, shadow: 0, aa: false, density: 1, far: 138 },
  medium: { dpr: 1.5, shadow: 1024, aa: true, density: 2, far: 202 },
  high: { dpr: 2, shadow: 2048, aa: true, density: 3, far: 275 },
}
export type Level = keyof typeof presets

function notice(message: string) {
  const panel = document.querySelector<HTMLElement>('#notice')!
  panel.hidden = false
  panel.querySelector('strong')!.textContent = message
}

export function display(view: HTMLElement, camera: THREE.PerspectiveCamera) {
  let renderer: THREE.WebGLRenderer
  let lost = false
  let level: Level
  function resize() {
    const width = view.clientWidth, height = view.clientHeight
    camera.aspect = width / height
    camera.far = presets[level].far
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, presets[level].dpr))
    renderer.setSize(width, height, false)
  }
  window.addEventListener('resize', resize)
  function configure(next: Level) {
    const { aa, shadow } = presets[next]
    if (!renderer || presets[level].aa !== aa) {
      const canvas = document.createElement('canvas')
      try {
        const context = canvas.getContext('webgl2', { antialias: aa, alpha: false })
        if (!context) throw new Error('WebGL2')
        const replacement = new THREE.WebGLRenderer({ canvas, context, antialias: aa })
        if (renderer) {
          renderer.dispose()
          renderer.forceContextLoss()
        }
        renderer = replacement
        view.replaceChildren(canvas)
      } catch {
        notice('无法启动 WebGL 2，请开启硬件加速或换用支持 WebGL 2 的浏览器。')
        return false
      }
      canvas.addEventListener('webglcontextlost', event => {
        if (canvas !== renderer.domElement) return
        event.preventDefault()
        lost = true
        notice('画面暂时中断，正在恢复。若长时间没有恢复，请重新加载并降低画质。')
      })
      canvas.addEventListener('webglcontextrestored', () => {
        if (canvas !== renderer.domElement) return
        document.querySelector<HTMLElement>('#notice')!.hidden = true
        lost = false
        configure(level)
      })
    }
    level = next
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.shadowMap.enabled = shadow > 0
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    resize()
    return true
  }
  return {
    configure,
    render(scene: THREE.Scene) {
      if (lost) return
      renderer.render(scene, camera)
      return renderer.info.render
    },
  }
}
