import type { IAutoMovieFluidDrops } from "@automovie/interface";
import type * as THREE from "three";

/** Inputs for projecting one sample of drops into instanced spheres. */
export interface IBuildFluidDropsObjectProps {
  /** The engine-derived sample of drops. */
  sample: IAutoMovieFluidDrops;

  /**
   * Borrowed drop material; without one the neutral default is drawn, with the
   * fault `material-missing`.
   */
  material?: THREE.Material;
}
