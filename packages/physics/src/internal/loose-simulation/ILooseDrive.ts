import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IJointDrive } from "./IJointDrive";

/** A loose coordinate that is driven toward its played motion for a time. */
export interface ILooseDrive extends Pick<
  IJointDrive,
  "raising" | "lowering" | "yields"
> {
  /** Number of the coordinate among those of the loose joints. */
  readonly number: number;

  /** Seconds. */
  readonly during: IAutoMovieMotionInterval;

  /** The played motion in the unit of the rig. */
  readonly wanted: IAutoMovieStagedCurve;

  /** Radians or metres for one unit of the rig. */
  readonly unit: number;
}
