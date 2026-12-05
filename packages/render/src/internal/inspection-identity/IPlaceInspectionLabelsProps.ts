import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

interface IPlaceInspectionLabelsPropsBox {
  path: string;
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

export interface IPlaceInspectionLabelsProps {
  /**
   * What to label: each path with its world box in metres.
   */
  boxes: readonly IPlaceInspectionLabelsPropsBox[];

  /**
   * The camera the picture is drawn through.
   */
  camera: THREE.Camera;

  /**
   * Picture width in pixels.
   */
  width: number;

  /**
   * Picture height in pixels.
   */
  height: number;

  /**
   * Size of one font pixel of the stamp, in picture pixels.
   */
  scale: number;
}
