import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/*
 * A solve's multipliers for the next convexification to start from, by the
 * next rows: a row takes the multiplier of the solved row that has its key.
 * Both lists of rows are walked in the order of their keys.
 * Parameter problem: The problem solved.
 * Parameter state: Its solve's iterates.
 * Parameter next: The rows of the next convexification.
 * Returns: Each next row's multiplier, absent where no solved row has its key.
 */
export function humanQuadraticProgramMultipliers(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  state: IAutoMovieMotionHumanQuadraticProgram.IState,
  next: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[],
): (number | undefined)[] {
  const solved: number[] = ordered(problem.rows);
  const out: (number | undefined)[] = next.map((): undefined => undefined);
  let at: number = 0;
  for (const r of ordered(next)) {
    const key: string = next[r]!.key!;
    while (at < solved.length && problem.rows[solved[at]!]!.key! <= key) ++at;
    if (at > 0 && problem.rows[solved[at - 1]!]!.key === key)
      out[r] = state.y[solved[at - 1]!]!;
  }
  return out;
}

/*
 * The places of the rows that have a key, in the order of the keys.
 */
function ordered(
  rows: readonly IAutoMovieMotionHumanQuadraticProgram.IRow[],
): number[] {
  const places: number[] = [];
  rows.forEach(
    (row: IAutoMovieMotionHumanQuadraticProgram.IRow, r: number): void => {
      if (row.key !== undefined) places.push(r);
    },
  );
  return places.sort((a: number, b: number): number =>
    rows[a]!.key! < rows[b]!.key! ? -1 : rows[a]!.key! > rows[b]!.key! ? 1 : 0,
  );
}
