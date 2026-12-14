import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface } from "../../carrier-support/human-support-step-plants/ISurface";

/** A quarter-turned tread and its rounding shared by the step plant suites. */
export namespace StepPlantsFixture {
  /** Rounding of a quarter turn, metres. */
  export const ROUNDING: number = 1e-12;

  /** A quarter turn about world up. */
  export const QUARTER: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);

  /** Whether two vectors agree within a quarter turn's rounding. */
  export function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): boolean {
    return AutoMovieCoreVector3.length(AutoMovieCoreVector3.subtract(actual, expected)) <= ROUNDING;
  }

  /** A 0.4 m by 1 m tread centred at (1.5, 0.2, 0), its width along world -z. */
  export const TREAD: ISurface = {
    id: "tread",
    origin: { x: 1.5, y: 0.2, z: 0 },
    rotation: QUARTER,
    width: 0.4,
    depth: 1,
  };
}
