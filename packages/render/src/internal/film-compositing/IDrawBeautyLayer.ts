import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderFilmAlpha } from "../../scene/lighting/AutoMovieRenderFilmAlpha";

/**
 * One layer of a film picture, as {@link sampleDrawBeauty} places and
 * accumulates it.
 */
export interface IDrawBeautyLayer {
  /**
   * The created subject.
   */
  scene: IAutoMovieRenderDrawScene<never>;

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
   * Place the layer at an output second: the drawn one or a sample's.
   */
  seek: (seconds: number) => Promise<void>;

  /**
   * The drawing camera at an output second, after `seek` to it.
   */
  camera: (seconds: number) => THREE.Camera;

  /**
   * How the picture's alpha is kept; absent draws it opaque.
   */
  alpha?: AutoMovieRenderFilmAlpha;

  /**
   * Told after each accumulated sample how many are drawn, of how many.
   */
  taken?: (drawn: number, of: number) => void;
}
