import type { IAutoMovieFluidSpraySample } from "@automovie/interface";
import type * as THREE from "three";

/** Inputs for projecting one spray sample into drops. */
export interface IBuildFluidSprayObjectProps {
  /** The engine-derived spray sample with its bounded particles. */
  sample: IAutoMovieFluidSpraySample;

  /**
   * Borrowed drop material; without one the neutral default is drawn, with the
   * fault `material-missing`.
   */
  material?: THREE.Material;
}
