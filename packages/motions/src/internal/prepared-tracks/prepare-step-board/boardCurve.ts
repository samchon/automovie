import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { polynomialThroughReads } from "../polynomialThroughReads";
import type { IBoardKey } from "./IBoardKey";

/** Prepare exact Hermite tangents, including a carrier moving against the swing. */
export function boardCurve(keys: readonly IBoardKey[]): IAutoMovieMotionHumanPreparedCurve {
  const coefficients: number[] = [];
  for (const [index, to] of keys.slice(1).entries()) {
    const from: IBoardKey = keys[index]!;
    const span: number = to.time - from.time;
    for (const axis of ["x", "y", "z"] as const) {
      const at: (u: number) => number = AutoMovieEngineMath.prepareCubicHermiteValue(
        from.point[axis],
        from.rate[axis],
        to.point[axis],
        to.rate[axis],
        span,
      );
      coefficients.push(
        ...polynomialThroughReads([at(0), at(1 / 3), at(2 / 3), at(1)], span),
      );
    }
  }
  return {
    times: keys.map(({ time }) => time),
    width: 3,
    degree: 3,
    coefficients,
  };
}
