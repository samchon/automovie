import type { IAutoMovieInspectionPickPoint } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPickDescriber } from "../../scene/inspection/IAutoMovieRenderPickDescriber";

/**
 * The settled scene, the camera the frame is drawn through and the point.
 */
export interface IPickInspectionProps {
  /**
   * The settled scene, before inspection overlays are installed.
   */
  scene: THREE.Scene;

  /**
   * The camera the frame is drawn through, with current matrices.
   */
  camera: THREE.Camera;

  /**
   * The point, as fractions of the frame from its top-left corner.
   */
  point: IAutoMovieInspectionPickPoint;

  /**
   * What the subject's own describers tell of a hit, after the built-in ones.
   */
  describers?: readonly IAutoMovieRenderPickDescriber[];
}
