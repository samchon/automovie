import type {
  IAutoMovieMotionHumanQuadraticProgram,
} from "@automovie/interface";

import type {
  IHumanQuadraticInteriorSessionSession,
} from "./IHumanQuadraticInteriorSessionSession";
import type {
  IHumanQuadraticInteriorSolution as ISolved,
} from "./IHumanQuadraticInteriorSolution";
import {
  humanQuadraticPreparationScaled,
} from "./humanQuadraticPreparationScaled";
import {
  solveScaledHumanQuadraticInterior as solveScaled,
} from "./solveScaledHumanQuadraticInterior";

/**
 * Bind a convex model and its trailing hard trust rows once. A retry changes
 * only their endpoints and the primal-dual start of the numerical solve.
 */
export function prepareHumanQuadraticInteriorBox(
  model: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  trust: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[],
  previous?: IHumanQuadraticInteriorSessionSession,
): (
  bounds: readonly IBoxBound[],
  session?: IHumanQuadraticInteriorSessionSession,
) => ISolved {
  const offset: number = model.rows.length;
  const { scaled, prepared } = humanQuadraticPreparationScaled(
    { ...model, rows: [...model.rows, ...trust] },
    previous?.scaling,
    previous?.prepared,
  );
  return (bounds, session): ISolved => {
    const lo: Float64Array = scaled.lo.slice();
    const hi: Float64Array = scaled.hi.slice();
    for (let i: number = 0; i < bounds.length; ++i) {
      const { l, u }: IBoxBound = bounds[i]!;
      const r: number = offset + i;
      if (l === Infinity || u === -Infinity || l > u)
        throw new RangeError(`Malformed quadratic row ${r}`);
      lo[r] = l * scaled.e[r]!;
      hi[r] = u * scaled.e[r]!;
    }
    return solveScaled({ ...scaled, lo, hi }, session, prepared);
  };
}

type IBoxBound = Pick<IAutoMovieMotionHumanQuadraticProgram.IRow, "l" | "u">;
