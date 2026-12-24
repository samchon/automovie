import type { IAutoMovieFluidSpraySample } from "@automovie/interface";
import type * as THREE from "three";

/** Inputs for projecting one spray sample into drops. */
export interface IBuildFluidSprayObjectProps {
  /** The engine-derived spray sample with its bounded particles. */
  sample: IAutoMovieFluidSpraySample;

  /** Borrowed drop material; a default the object owns is created when absent. */
  material?: THREE.Material;
}
