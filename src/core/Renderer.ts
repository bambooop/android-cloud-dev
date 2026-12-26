import * as THREE from 'three';
import type { QualityConfig } from './Quality';

export class CoreRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly canvas: HTMLCanvasElement;
  readonly supportsHalfFloatRenderTarget: boolean;
  readonly maxSamples: number;

  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
      depth: true,
    });

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Tone mapping is handled once by PostFX (ACES_FILMIC) to avoid double tone-mapping.
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.info.autoReset = false;

    this.canvas = this.renderer.domElement;
    this.canvas.className = 'scene-canvas';
    container.appendChild(this.canvas);

    const gl = this.renderer.getContext();
    const isWebGL2 = this.renderer.capabilities.isWebGL2;
    this.supportsHalfFloatRenderTarget = Boolean(
      isWebGL2 &&
        (gl.getExtension('EXT_color_buffer_float') ||
          gl.getExtension('EXT_color_buffer_half_float')),
    );
    this.maxSamples = isWebGL2
      ? Math.min(4, this.renderer.capabilities.maxSamples || 0)
      : 0;
  }

  applyQuality(quality: QualityConfig): void {
    const dpr = Math.min(window.devicePixelRatio || 1, quality.dprCap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = quality.shadowsEnabled;
    this.renderer.shadowMap.needsUpdate = true;
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    this.renderer.setSize(w, h, false);
  }

  dispose(): void {
    this.renderer.dispose();
    this.canvas.remove();
  }
}
