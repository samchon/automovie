import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/**
 * Prepared curves written by hand, whose reads a test computes in closed form.
 */
export namespace preparedCurve {
  /** A value held for every second. */
  export function held(
    ...values: readonly number[]
  ): IAutoMovieMotionHumanPreparedCurve {
    return {
      times: [0, 1],
      width: values.length as 1 | 3,
      degree: 0,
      coefficients: values,
    };
  }

  /** A value moved at a constant rate from second 0 to `span`. */
  export function line(
    span: number,
    from: readonly number[],
    to: readonly number[],
  ): IAutoMovieMotionHumanPreparedCurve {
    return {
      times: [0, span],
      width: from.length as 1 | 3,
      degree: 1,
      coefficients: from.flatMap((value: number, i: number): number[] => [
        value,
        (to[i]! - value) / span,
      ]),
    };
  }

  /** A turn about +Y at a constant rate, from no turn to `degrees`. */
  export function yaw(
    span: number,
    degrees: number,
  ): IAutoMovieMotionHumanPreparedCurve {
    return {
      times: [0, span],
      width: 4,
      degree: 1,
      coefficients: [0, 0, 0, (degrees * Math.PI) / 180 / span, 0, 0],
      origins: [0, 0, 0, 1],
    };
  }
}
