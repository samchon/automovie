import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

export interface IDrawBeautyPlateProps {
  /**
   * The created subject, placed at the drawn second.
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
}
