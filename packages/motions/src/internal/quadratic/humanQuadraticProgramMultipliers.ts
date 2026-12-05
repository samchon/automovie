import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/**
 * Read a completed solve's multipliers by its original row keys. Rows without
 * keys are absent, and the last multiplier of a repeated key wins.
 */
export function humanQuadraticProgramMultipliers(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  state: IAutoMovieMotionHumanQuadraticProgram.IState,
): Map<string, number> {
  const multipliers = new Map<string, number>();
  problem.rows.forEach(
    ({ key }: IAutoMovieMotionHumanQuadraticProgram.IRow, r: number): void => {
      if (key !== undefined) multipliers.set(key, state.y[r]!);
    },
  );
  return multipliers;
}
