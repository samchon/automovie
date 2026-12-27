import * as THREE from "three";

import type { AutoMovieRenderFilmAlpha } from "../../scene/lighting/AutoMovieRenderFilmAlpha";
import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";

/** The `props` argument of `applyFilmMediumPass`. */
export interface IFilmMediumPassProps {
  /**
   * The renderer, whose shadow maps the scene's render just drew.
   */
  renderer: IAutoMovieRenderFilmResponseRenderer;

  /**
   * The scene, carrying its medium.
   */
  scene: THREE.Scene;

  /**
   * The camera the linear target was drawn through.
   */
  camera: THREE.Camera;

  /**
   * The linear target with its depth texture.
   */
  linear: THREE.WebGLRenderTarget;

  /**
   * The accumulation sample index, 0 for a single draw.
   */
  index: number;

  /**
   * The samples that the picture is the mean of; absent for a single draw.
   */
  count?: number;

  /**
   * How the picture's alpha is kept; absent marches an opaque picture, as
   * `buildMediumShader` states for each.
   */
  alpha?: AutoMovieRenderFilmAlpha;

  /**
   * The visible objects of the scene, where the caller lists them.
   */
  shown?: readonly THREE.Object3D[];
}
