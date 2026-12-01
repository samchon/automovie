import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";

/*
 * Each via point's velocity and acceleration on the periodic minimum-jerk
 * path: the same jerk and snap continuity at every point, the last joined to
 * the first across the period, a block-cyclic system solved by Gaussian
 * elimination with partial pivoting (Golub and Van Loan, section 3.4).
 * Parameter times: The points' seconds within one period, strictly ascending.
 * Parameter x: Each point's coordinates.
 * Parameter period: The period, seconds, longer than the points' span.
 * Returns: The velocities and accelerations.
 */
export function humanMinimumJerkSplineCyclic(
  times: readonly number[],
  x: readonly (readonly number[])[],
  period: number,
): IHumanMinimumJerkSplineDerivatives {
  const m: number = times.length;
  const d: number = x[0]?.length ?? 0;
  const size: number = 2 * m;
  function span(k: number): number {
    // The interval from point k to point k + 1, across the period at the end.
    const next: number = k + 1 < m ? times[k + 1]! : times[0]! + period;
    return next - times[k]!;
  }
  const matrix: number[][] = Array.from({ length: size }, (): number[] =>
    new Array<number>(size).fill(0),
  );
  const right: number[][] = Array.from({ length: size }, (): number[] =>
    new Array<number>(d).fill(0),
  );
  for (let k: number = 0; k < m; ++k) {
    const before: number = (k - 1 + m) % m;
    const after: number = (k + 1) % m;
    const hl: number = span(before);
    const hr: number = span(k);
    function add(row: number, point: number, block: Pair): void {
      matrix[row]![2 * point] = matrix[row]![2 * point]! + block[0];
      matrix[row]![2 * point + 1] = matrix[row]![2 * point + 1]! + block[1];
    }
    // Jerk continuity, then snap continuity, as in `derivatives`.
    add(2 * k, before, [-24 / hl ** 2, -3 / hl]);
    add(2 * k, k, [-36 / hl ** 2 + 36 / hr ** 2, 9 / hl + 9 / hr]);
    add(2 * k, after, [24 / hr ** 2, -3 / hr]);
    add(2 * k + 1, before, [-168 / hl ** 3, -24 / hl ** 2]);
    add(2 * k + 1, k, [
      -192 / hl ** 3 - 192 / hr ** 3,
      36 / hl ** 2 - 36 / hr ** 2,
    ]);
    add(2 * k + 1, after, [-168 / hr ** 3, 24 / hr ** 2]);
    for (let c: number = 0; c < d; ++c) {
      const r: number = x[after]![c]! - x[k]![c]!;
      const l: number = x[k]![c]! - x[before]![c]!;
      right[2 * k]![c] = (60 * r) / hr ** 3 - (60 * l) / hl ** 3;
      right[2 * k + 1]![c] = (-360 * r) / hr ** 4 - (360 * l) / hl ** 4;
    }
  }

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
  return {
    velocities: times.map((_: number, k: number): number[] => z[2 * k]!),
    accelerations: times.map(
      (_: number, k: number): number[] => z[2 * k + 1]!,
    ),
  };
}

/*
 * A pair of numbers: one block row.
 */
type Pair = [number, number];
