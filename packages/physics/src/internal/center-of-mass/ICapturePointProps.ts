import type { IAutoMovieVector3 } from "@automovie/interface";

/** Inputs for computing the Instantaneous Capture Point (extrapolated centre of mass). */
export interface ICapturePointProps {
  /** World centre of mass in metres. */
  readonly center: IAutoMovieVector3;

  /** World centre-of-mass linear velocity in metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** Support plane elevation in metres (derives `L = center.y - floor` when `pendulumLength` is omitted). */
  readonly floor: number;

  /** Optional explicit pendulum length in metres (for SDK stability requests prescribing hip-height ratios). */
  readonly pendulumLength?: number;

  /** Gravity magnitude in m/s^2 (defaults to standard gravity). */
  readonly gravity?: number;
}
