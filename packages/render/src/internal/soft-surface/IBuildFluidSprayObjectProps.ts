import type { IAutoMovieFluidSpraySample } from "@automovie/interface";
import * as THREE from "three";

export interface IBuildFluidSprayObjectProps {
  sample: IAutoMovieFluidSpraySample;
  /**
   * Borrowed spray material; a normal-blending default is owned when absent.
   */
  material?: THREE.PointsMaterial;
}
