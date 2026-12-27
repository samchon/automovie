import type * as THREE from "three";

/** The occlusion targets of one raster. */
export interface IFilmIndirectTargets {
  /** Raster width in pixels. */
  width: number;

  /** Raster height in pixels. */
  height: number;

  /** Raster pixels per side of the block that one texel of `raw` stands for. */
  block: number;

  /** View-space normals with the depth texture. */
  normal: THREE.WebGLRenderTarget;

  /** Visibility before the blur. */
  raw: THREE.WebGLRenderTarget;

  /** Blurred visibility, read by the patched materials. */
  visibility: THREE.WebGLRenderTarget;
}
