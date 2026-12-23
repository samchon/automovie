import * as THREE from "three";

import type { ICameraOcclusionDrawable } from "./ICameraOcclusionDrawable";
import type { ICameraOcclusionRegion } from "./ICameraOcclusionRegion";

/**
 * The admitted scene, its drawables and the subject's raster region.
 */
export interface IRenderCameraOcclusionMasksProps {
  /**
   * Native Draw renderer, with the default framebuffer selected.
   */
  renderer: THREE.WebGLRenderer;

  /**
   * Original scene before inspection.
   */
  scene: THREE.Scene;

  /**
   * Original delivery camera with the delivery aspect and crop realized.
   */
  camera: THREE.PerspectiveCamera;

  /**
   * Delivered raster width in native samples.
   */
  sampleWidth: number;

  /**
   * Delivered raster height in native samples.
   */
  sampleHeight: number;

  /**
   * Native sample rectangle the subject can reach.
   */
  region: ICameraOcclusionRegion;

  /**
   * Native Draw samples along a side of each delivered pixel.
   */
  factor: number;

  /**
   * Depth bits of the delivered canvas, which the scratch target must match.
   */
  depthBits: number;

  /**
   * Every admitted drawable of the delivery scene.
   */
  drawables: readonly ICameraOcclusionDrawable[];

  /**
   * One isolated pass, or a second composite pass when a blocker may cover the
   * subject.
   */
  passes: 1 | 2;
}
