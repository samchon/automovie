import type * as THREE from "three";

import type { IDrawPixelPackContext } from "./IDrawPixelPackContext";

/**
 * Reusable WebGL2 GPU resources for area-filter
 * downsampling, straight-alpha unpremultiplication, Y-flipping and async
 * readback through pooled `PIXEL_PACK_BUFFER`s.
 */
export interface IDrawDownsampler {
  /** Whether GPU downsampling and async PBO readback are supported. */
  readonly enabled: boolean;

  /** The WebGL2 context the pooled pack buffers belong to. */
  readonly context: IDrawPixelPackContext | undefined;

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

  /** Half-float render target for >8-bit and HDR frame readback, allocated lazily. */
  deepTarget?: THREE.WebGLRenderTarget;

  /** Half-float target width currently allocated. */
  deepWidth?: number;

  /** Half-float target height currently allocated. */
  deepHeight?: number;

  /** Downsampled top-down half-float output target (`deepOutWidth x deepOutHeight`). */
  deepOutTarget?: THREE.WebGLRenderTarget;

  /** Downsampled half-float output target width currently allocated. */
  deepOutWidth?: number;

  /** Downsampled half-float output target height currently allocated. */
  deepOutHeight?: number;

  /** Full-screen quad geometry for half-float downsampling, allocated lazily. */
  deepGeometry?: THREE.PlaneGeometry;

  /** GLSL3 half-float area filter and optional unpremultiply shader. */
  deepMaterial?: THREE.RawShaderMaterial;

  /** Scene holding the half-float downsampling quad. */
  deepScene?: THREE.Scene;

  /** Orthographic camera framing clip space for half-float downsampling. */
  deepCamera?: THREE.OrthographicCamera;

  /**
   * Idle half-float CPU readback buffers of `deepReadLength` elements each. A
   * deep readback takes one and returns it once `packHalfFloatPixels` finishes
   * reading it, so overlapping async readbacks never share one.
   */
  deepReadBuffers?: Uint16Array[];

  /** Element length of every pooled half-float readback buffer, `0` before first use. */
  deepReadLength?: number;

  /** The PQ code of each half that a picture of this renderer has held, -1 for the others. */
  pqCodes?: Int32Array;

  /** The PQ code of each 8-bit sRGB byte met on this renderer, -1 for the others. */
  srgbPqCodes?: Int32Array;

  /** The neutral HLG code of each half met on this renderer, -1 for the others. */
  hlgNeutralCodes?: Int32Array;

  /** The neutral HLG code of each 8-bit sRGB byte met on this renderer, -1 for the others. */
  srgbHlgNeutralCodes?: Int32Array;

  /** Full-screen quad geometry, allocated lazily. */
  geometry: THREE.PlaneGeometry | undefined;

  /** GLSL3 area filter and unpremultiply shader. */
  material: THREE.RawShaderMaterial | undefined;

  /** Scene holding the single full-screen quad. */
  scene: THREE.Scene | undefined;

  /** Orthographic camera framing clip space. */
  camera: THREE.OrthographicCamera | undefined;

  /**
   * Idle pack buffers of `packBytes` each for 8-bit (`Uint8Array`) readbacks. A
   * readback takes one and returns it once its bytes are copied out, so
   * overlapping readbacks never share one.
   */
  readonly packs: WebGLBuffer[];

  /** Byte size of every pooled 8-bit pack buffer, `0` before the first readback. */
  packBytes: number;

  /**
   * Idle pack buffers of `deepPackBytes` each for half-float (`Uint16Array`)
   * readbacks, kept separate from `packs` so alternating beauty and control
   * passes never reallocate PBOs.
   */
  deepPacks?: WebGLBuffer[];

  /** Byte size of every pooled half-float pack buffer, `0` before the first readback. */
  deepPackBytes?: number;

  /** Whether GPU resources have been released. */
  disposed: boolean;
}
