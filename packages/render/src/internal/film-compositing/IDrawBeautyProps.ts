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
   * True when the camera draws one face of a panorama, which keeps full geometry.
   */
  panorama?: boolean;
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
  /**
   * When true, write uncut linear light (pre-tone-curve) into the bound
   * half-float target for PQ or HLG delivery.
   */
  uncut?: boolean;
  /**
   * When true, draw through the half-float response pipeline without 8-bit
   * dithering for >8-bit delivery.
   */
  deep?: boolean;
}
