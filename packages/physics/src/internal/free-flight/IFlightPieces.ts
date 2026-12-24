import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** The root of a body over a part of its flight as stored curves. */
export interface IFlightPieces {
  /** Metres. */
  readonly place: IAutoMovieStagedCurve;

  /** Its attitude, with the same seconds. */
  readonly attitude: IAutoMovieStagedCurve;

  /** Greatest measured error of the place, metres. */
  readonly distance: number;

  /** Greatest measured error of the attitude, radians. */
  readonly angle: number;
}
