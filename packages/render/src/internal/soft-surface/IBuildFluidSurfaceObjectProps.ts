import type {
  AutoMovieWaterFeatureMode,
  IAutoMovieFluidSurface,
} from "@automovie/interface";
import * as THREE from "three";

export interface IBuildFluidSurfaceObjectProps {
  surface: IAutoMovieFluidSurface;
  /**
   * Water material; a translucent default is created when absent.
   */
  material?: THREE.Material;
  /**
   * Feature mode recorded as flowing metadata; a supplied shader may consume
   * it.
   */
  mode?: AutoMovieWaterFeatureMode;
}
