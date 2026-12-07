import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkStepFootStep } from "../IWalkStepFootStep";
import type { ILeaving } from "./ILeaving";

/**
 * A foot's footprints over its footfalls.
 */
export interface IFootprints {
  /**
   * What it stands on before a footfall of its own.
   */
  before: (step: IWalkStepFootStep) => ILeaving;

  /**
   * Where it stands at a second: the last footprint it landed on by then, or
   * where it stood at the start.
   */
  stood: (t: number) => IAutoMovieVector3;
}
