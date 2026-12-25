import type { IAutoMovieFluidSurface } from "@automovie/interface";
import * as THREE from "three";

export interface IBuildFluidSurfaceObjectProps {
  surface: IAutoMovieFluidSurface;
  /**
   * Borrowed material of the liquid; without one the neutral default is drawn,
   * with the fault `material-missing`.
   */
  material?: THREE.Material;
}
