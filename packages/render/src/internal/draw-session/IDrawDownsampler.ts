import type * as THREE from "three";

/**
 * Reusable WebGL2 GPU resources for bit-exact 2x2 area-filter downsampling and
 * Y-flipping of a supersampled drawing buffer before readback.
 */
export interface IDrawDownsampler {
  /** Whether GPU downsampling is supported on this renderer. */
  readonly enabled: boolean;

  /** Source drawing-buffer width currently allocated (`outputWidth * 2`). */
  sourceWidth: number;

  /** Source drawing-buffer height currently allocated (`outputHeight * 2`). */
  sourceHeight: number;

  /** Copy of the supersampled default framebuffer, allocated lazily. */
  source: THREE.FramebufferTexture | undefined;

  /** Top-down straight-alpha output target (`outputWidth x outputHeight`). */
  target: THREE.WebGLRenderTarget | undefined;

  /** Full-screen quad geometry, allocated lazily. */
  geometry: THREE.PlaneGeometry | undefined;

  /** GLSL3 exact integer 2x2 box-filter and unpremultiply shader. */
  material: THREE.RawShaderMaterial | undefined;

  /** Scene holding the single full-screen quad. */
  scene: THREE.Scene | undefined;

  /** Orthographic camera framing clip space. */
  camera: THREE.OrthographicCamera | undefined;

  /** Whether GPU resources have been released. */
  disposed: boolean;
}
