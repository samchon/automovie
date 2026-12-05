import * as THREE from "three";
import type { AutoMovieRenderFilmAlpha } from "../../scene/AutoMovieRenderFilmAlpha";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/*
 * Types of `AutoMovieDrawBeauty`.
 */
/**
 * One layer of a film picture, as `sample` places and accumulates it.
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
}
