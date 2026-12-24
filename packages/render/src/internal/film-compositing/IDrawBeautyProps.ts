import type { IAutoMovieFilmOptics } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderFilmAlpha } from "../../scene/lighting/AutoMovieRenderFilmAlpha";

export interface IDrawBeautyProps {
  /**
   * The created subject, placed at the layer.
   */
  scene: IAutoMovieRenderDrawScene<never>;
  /**
   * The camera drawn through.
   */
  camera: THREE.Camera;
  /**
   * The drawn second.
   */
  seconds: number;
  /**
   * Drawn raster width in pixels.
   */
  width: number;
  /**
   * Drawn raster height in pixels.
   */
  height: number;
  /**
   * Drawn pixels per side of an output pixel; one when absent.
   */
  supersample?: number;
  /**
   * The optics `sample` accumulated with, or undefined for one sample.
   */
  sampled: IAutoMovieFilmOptics | undefined;
  /**
   * How the picture's alpha is kept; absent draws it opaque.
   */
  alpha?: AutoMovieRenderFilmAlpha;
}
