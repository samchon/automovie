import * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IFilmHaze } from "../volumetric-lighting/IFilmHaze";

/** The `props` argument of `addFilmSample`. */
export interface IFilmSampleSumProps {
  /**
   * The renderer.
   */
  renderer: IAutoMovieRenderFilmResponseRenderer;

  /**
   * The scene, placed at this sample's second.
   */
  scene: THREE.Scene;

  /**
   * The camera of this sample.
   */
  camera: THREE.Camera;

  /**
   * The stage's linear half-float target with its depth.
   */
  linear: THREE.WebGLRenderTarget;

  /**
   * This sample's index, from 0.
   *
   * @minimum 0
   * @multipleOf 1
   */
  index: number;

  /**
   * The number of samples of the second, at least 2.
   *
   * @minimum 2
   * @multipleOf 1
   */
  count: number;

  /**
   * Marches the scene's media over the sample's linear light before it is
   * added; absent leaves the media out.
   */
  march?: (shown?: readonly THREE.Object3D[]) => IFilmHaze | null;

  /**
   * The visible objects of the scene, where the caller lists them.
   */
  shown?: readonly THREE.Object3D[];
}
