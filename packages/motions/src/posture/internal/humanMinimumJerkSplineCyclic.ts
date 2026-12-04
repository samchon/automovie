import type { IHumanMinimumJerkSplineDerivatives } from "../../internal/posture-curves/IHumanMinimumJerkSplineDerivatives";

/*
 * Each via point's velocity and acceleration on the periodic minimum-jerk
 * path: the same jerk and snap continuity at every point, the last joined to
 * the first across the period, a block-cyclic system solved by Gaussian
 * elimination with partial pivoting (Golub and Van Loan, section 3.4).
 * Parameter times: The points' seconds within one period, strictly ascending.
 * Parameter x: Each point's coordinates.
 * Parameter period: The period, seconds, longer than the points' span.
 * Returns: Each point's velocity and acceleration.
 */
export function humanMinimumJerkSplineCyclic(
  times: readonly number[],
  x: readonly (readonly number[])[],
  period: number,
): IHumanMinimumJerkSplineDerivatives[] {
  const m: number = times.length;
  const d: number = x[0]?.length ?? 0;
  const size: number = 2 * m;
  function span(k: number): number {
    // The interval from point k to point k + 1, across the period at the end.
    const next: number = k + 1 < m ? times[k + 1]! : times[0]! + period;
    return next - times[k]!;
  }
  const coordinates: number[] = Array.from(
    { length: d },
    (_: unknown, c: number): number => c,
  );
  const rows: IRow[] = times.flatMap((_: number, k: number): IRow[] => {
    const before: number = (k - 1 + m) % m;
    const after: number = (k + 1) % m;
    const hl: number = span(before);
    const hr: number = span(k);
    // Jerk continuity, then snap continuity, as in `derivatives`.
    return [
      {
        coef: blocked(size, [
          [before, [-24 / hl ** 2, -3 / hl]],
          [k, [-36 / hl ** 2 + 36 / hr ** 2, 9 / hl + 9 / hr]],
          [after, [24 / hr ** 2, -3 / hr]],
        ]),
        right: coordinates.map((c: number): number => {
          const r: number = x[after]![c]! - x[k]![c]!;
          const l: number = x[k]![c]! - x[before]![c]!;
          return (60 * r) / hr ** 3 - (60 * l) / hl ** 3;
        }),
      },
      {
        coef: blocked(size, [
          [before, [-168 / hl ** 3, -24 / hl ** 2]],
          [
            k,
            [-192 / hl ** 3 - 192 / hr ** 3, 36 / hl ** 2 - 36 / hr ** 2],
          ],
          [after, [-168 / hr ** 3, 24 / hr ** 2]],
        ]),
        right: coordinates.map((c: number): number => {
          const r: number = x[after]![c]! - x[k]![c]!;
          const l: number = x[k]![c]! - x[before]![c]!;
          return (-360 * r) / hr ** 4 - (360 * l) / hl ** 4;
        }),
      },
    ];
  });
  const matrix: number[][] = rows.map((row: IRow): number[] => row.coef);
  const right: number[][] = rows.map((row: IRow): number[] => row.right);

  // Gaussian elimination with partial pivoting, every coordinate at once.
  for (let col: number = 0; col < size; ++col) {
    let pivot: number = col;
    for (let row: number = col + 1; row < size; ++row)
      if (Math.abs(matrix[row]![col]!) > Math.abs(matrix[pivot]![col]!))
        pivot = row;
    [matrix[col], matrix[pivot]] = [matrix[pivot]!, matrix[col]!];
    [right[col], right[pivot]] = [right[pivot]!, right[col]!];
    for (let row: number = col + 1; row < size; ++row) {
      const factor: number = matrix[row]![col]! / matrix[col]![col]!;
      if (factor === 0) continue;
      for (let k: number = col; k < size; ++k)
        matrix[row]![k] = matrix[row]![k]! - factor * matrix[col]![k]!;
      for (let c: number = 0; c < d; ++c)
        right[row]![c] = right[row]![c]! - factor * right[col]![c]!;
    }
  }
  const z: number[][] = right.map((row: number[]): number[] => [...row]);
  for (let row: number = size - 1; row >= 0; --row)
    for (let c: number = 0; c < d; ++c) {
      let s: number = z[row]![c]!;
      for (let k: number = row + 1; k < size; ++k)
        s -= matrix[row]![k]! * z[k]![c]!;
      z[row]![c] = s / matrix[row]![row]!;
    }
  return times.map(
    (_: number, k: number): IHumanMinimumJerkSplineDerivatives => ({
      velocity: z[2 * k]!,
      acceleration: z[2 * k + 1]!,
    }),
  );
}

/*
 * A row of zeros with each point's block added in turn.
 */
function blocked(
  size: number,
  blocks: readonly (readonly [number, Pair])[],
): number[] {
  return Array.from({ length: size }, (_: unknown, column: number): number =>
    blocks.reduce(
      (sum: number, [point, block]): number =>
        column === 2 * point
          ? sum + block[0]
          : column === 2 * point + 1
            ? sum + block[1]
            : sum,
      0,
    ),
  );
}

/*
 * A pair of numbers: one block row.
 */
type Pair = [number, number];

/*
 * One equation, its right side by coordinate.
 */
interface IRow {
  coef: number[];
  right: number[];
}
