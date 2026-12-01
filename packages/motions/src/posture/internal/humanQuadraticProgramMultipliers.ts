import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/*
 * A solve's multipliers by its rows' keys, for the next convexification to
 * start from.
 * Parameter problem: The problem solved.
 * Parameter state: Its solve's iterates.
 * Returns: Each keyed row's multiplier.
 */
export function humanQuadraticProgramMultipliers(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  state: IAutoMovieMotionHumanQuadraticProgram.IState,
): Map<string, number> {
  const out: Map<string, number> = new Map();
  problem.rows.forEach(
    (row: IAutoMovieMotionHumanQuadraticProgram.IRow, r: number): void => {
      if (row.key !== undefined) out.set(row.key, state.y[r]!);
    },
  );
  return out;
}
