import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticInitial } from "./IHumanQuadraticInitial";
import type { IHumanQuadraticModelModel } from "./IHumanQuadraticModelModel";
import type { IHumanQuadraticSolveResult } from "./IHumanQuadraticSolveResult";
import { humanQuadraticPreparationScaled } from "./humanQuadraticPreparationScaled";
import { prepareHumanQuadraticSolve } from "./prepareHumanQuadraticSolve";

/**
 * Admit and snapshot a fixed convexification without retaining its source.
 *
 * The numeric preparation owns scaled P, q and A copies. `tolerance` is the
 * public solver's relative residual tolerance. Returns one caller-owned
 * model. Refuses malformed data or noninvertible scaling.
 */
export function prepareHumanQuadraticModel(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  tolerance: number,
): IHumanQuadraticModelModel {
  const s: IHumanQuadraticBandScaled =
    humanQuadraticPreparationScaled(problem).scaled;
  const solved: ReturnType<typeof prepareHumanQuadraticSolve> =
    prepareHumanQuadraticSolve(s, tolerance);
  const rows: readonly IRow[] = problem.rows.map(
    (row: IAutoMovieMotionHumanQuadraticProgram.IRow, r: number): IRow => ({
      l: row.l,
      u: row.u,
      weight: row.weight,
      scaled: { lo: s.lo[r]!, hi: s.hi[r]!, weight: s.weight[r]! },
      scale: s.e[r]!,
    }),
  );
  return {
    solve: (
      bounds: readonly Pick<
        IAutoMovieMotionHumanQuadraticProgram.IRow,
        OfBoundsItem
      >[],
      warm?: IAutoMovieMotionHumanQuadraticProgram.IState,
      duals?: readonly (number | undefined)[],
      initial?: IHumanQuadraticInitial,
    ): IHumanQuadraticSolveResult => {
      if (bounds.length !== s.m)
        throw new RangeError("Malformed quadratic row count");
      const current: readonly IScaled[] = rows.map(
        (row: IRow, r: number): IScaled => {
          const { l, u, weight }: Pick<
            IAutoMovieMotionHumanQuadraticProgram.IRow,
            OfNext
          > = bounds[r]!;
          if (
            Object.is(row.l, l) &&
            Object.is(row.u, u) &&
            Object.is(row.weight, weight)
          )
            return row.scaled;
          if (
            l === Infinity ||
            u === -Infinity ||
            l > u ||
            (weight !== undefined && weight < 0)
          )
            throw new RangeError(`Malformed quadratic row ${r}`);
          return {
            lo: l * row.scale,
            hi: u * row.scale,
            weight: weight === undefined ? -1 : (s.c * weight) / row.scale,
          };
        },
      );
      return solved(
        bounds,
        {
          lo: Float64Array.from(current, ({ lo }: IScaled): number => lo),
          hi: Float64Array.from(current, ({ hi }: IScaled): number => hi),
          weight: Float64Array.from(
            current,
            ({ weight }: IScaled): number => weight,
          ),
        },
        warm,
        duals,
        initial,
      );
    },
  };
}

/**
 * A row's own interval and weight, what they are scaled, and its scale.
 */
interface IRow {
  l: number;
  u: number;
  weight: number | undefined;
  scaled: IScaled;
  scale: number;
}

/**
 * A row's scaled interval and weight.
 */
interface IScaled {
  lo: number;
  hi: number;
  weight: number;
}

type OfNext = "l" | "u" | "weight" | "key";

type OfBoundsItem = "l" | "u" | "weight" | "key";
