import type * as THREE from "three";

/**
 * Reusable WebGL2 GPU resources for bit-exact 1x / 2x2 area-filter
 * downsampling, straight-alpha unpremultiplication, Y-flipping and async PBO
 * readback via `WebGLRenderer.readRenderTargetPixelsAsync`.
 */
export interface IDrawDownsampler {
  /** Whether GPU downsampling and async PBO readback are supported. */
  readonly enabled: boolean;

  /** Source drawing-buffer width currently allocated. */
  sourceWidth: number;

  /** Source drawing-buffer height currently allocated. */
  sourceHeight: number;

  /** Output target width currently allocated (`sourceWidth / factor`). */
  targetWidth: number;

  /** Output target height currently allocated (`sourceHeight / factor`). */
  targetHeight: number;

  /** Copy of the default framebuffer, allocated lazily. */
  source: THREE.FramebufferTexture | undefined;

  /** Top-down straight-alpha output target (`targetWidth x targetHeight`). */
  target: THREE.WebGLRenderTarget | undefined;

  /** Full-screen quad geometry, allocated lazily. */
  geometry: THREE.PlaneGeometry | undefined;

  /** GLSL3 exact integer 1x / 2x2 filter and unpremultiply shader. */
  material: THREE.RawShaderMaterial | undefined;

  /** Scene holding the single full-screen quad. */
  scene: THREE.Scene | undefined;

  /** Orthographic camera framing clip space. */
  camera: THREE.OrthographicCamera | undefined;

  /** Whether GPU resources have been released. */
  disposed: boolean;
}
