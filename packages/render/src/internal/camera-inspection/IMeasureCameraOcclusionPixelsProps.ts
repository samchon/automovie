import * as THREE from "three";

/**
 * One full audit of an original placed Draw frame.
 */
export interface IMeasureCameraOcclusionPixelsProps {
  /**
   * Native Draw renderer, with the default framebuffer selected.
   */
  renderer: THREE.WebGLRenderer;

  /**
   * Original scene before inspection, with its source semantic binding.
   */
  scene: THREE.Scene;

  /**
   * Original delivery camera with the delivery aspect and crop realized.
   */
  camera: THREE.PerspectiveCamera;

  /**
   * Source-resolved root of the current subject requirement.
   */
  target: THREE.Object3D;

  /**
   * Delivered raster width in pixels.
   */
  width: number;

  /**
   * Delivered raster height in pixels.
   */
  height: number;

  /**
   * Native Draw samples along a side of each delivered pixel.
   */
  factor: number;
}
