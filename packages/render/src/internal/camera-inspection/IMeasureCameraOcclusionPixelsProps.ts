import * as THREE from "three";

/**
 * One full audit of an original placed Draw frame.
 */
export interface IMeasureCameraOcclusionPixelsProps {
  /**
   * The renderer that draws the delivery.
   */
  renderer: THREE.WebGLRenderer;

  /**
   * Original scene before inspection.
   */
  scene: THREE.Scene;

  /**
   * Original delivery camera with the delivery aspect and crop realized.
   */
  camera: THREE.Camera;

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
