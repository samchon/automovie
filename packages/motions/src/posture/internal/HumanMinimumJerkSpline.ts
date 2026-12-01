import { AutoMovieEngineMatrix2 } from "@automovie/engine";
import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";

/*
 * Each via point's velocity and acceleration on the minimum-jerk path.
 * Parameter times: The points' seconds, strictly ascending.
 * Parameter x: Each point's coordinates.
 * Returns: The velocities and accelerations, zero at both ends.
 */
export function humanMinimumJerkSplineDerivatives(
  times: readonly number[],
  x: readonly (readonly number[])[],
): IHumanMinimumJerkSplineDerivatives {
  const n: number = times.length;
  const d: number = x[0]?.length ?? 0;
  const velocities: number[][] = times.map((): number[] =>
    new Array<number>(d).fill(0),
  );
  const accelerations: number[][] = times.map((): number[] =>
    new Array<number>(d).fill(0),
  );
  const m: number = n - 2;
  if (m < 1) return { velocities, accelerations };

  // Row i is interior point k = i + 1: its jerk and its snap continuity,
  // A z(k-1) + B z(k) + C z(k+1) = r, z = (velocity, acceleration).
  const A: Block[] = [];
  const B: Block[] = [];
  const C: Block[] = [];
  const r: [number[], number[]][] = [];
  for (let k: number = 1; k <= m; ++k) {
    const hl: number = times[k]! - times[k - 1]!;
    const hr: number = times[k + 1]! - times[k]!;
    A.push([
      [-24 / hl ** 2, -3 / hl],
      [-168 / hl ** 3, -24 / hl ** 2],
    ]);
    B.push([
      [-36 / hl ** 2 + 36 / hr ** 2, 9 / hl + 9 / hr],
      [-192 / hl ** 3 - 192 / hr ** 3, 36 / hl ** 2 - 36 / hr ** 2],
    ]);
    C.push([
      [24 / hr ** 2, -3 / hr],
      [-168 / hr ** 3, 24 / hr ** 2],
    ]);
    const jerk: number[] = [];
    const snap: number[] = [];
    for (let c: number = 0; c < d; ++c) {
      const right: number = x[k + 1]![c]! - x[k]![c]!;
      const left: number = x[k]![c]! - x[k - 1]![c]!;
      jerk.push((60 * right) / hr ** 3 - (60 * left) / hl ** 3);
      snap.push((-360 * right) / hr ** 4 - (360 * left) / hl ** 4);
    }
    r.push([jerk, snap]);
  }

  // Forward elimination: B'(i) = B(i) - A(i) B'(i-1)⁻¹ C(i-1), and the right
  // side alike; the end points' zero velocity and acceleration drop out.
  const pivots: Block[] = [];
  const sides: [number[], number[]][] = [];
  for (let i: number = 0; i < m; ++i) {
    if (i === 0) {
      pivots.push(B[0]!);
      sides.push([[...r[0]![0]], [...r[0]![1]]]);
      continue;
    }
    const factor: Block = multiply(
      A[i]!,
      AutoMovieEngineMatrix2.inverse(pivots[i - 1]!),
    );
    pivots.push(subtract(B[i]!, multiply(factor, C[i - 1]!)));
    sides.push([
      r[i]![0].map(
        (v: number, c: number): number =>
          v -
          factor[0][0] * sides[i - 1]![0][c]! -
          factor[0][1] * sides[i - 1]![1][c]!,
      ),
      r[i]![1].map(
        (v: number, c: number): number =>
          v -
          factor[1][0] * sides[i - 1]![0][c]! -
          factor[1][1] * sides[i - 1]![1][c]!,
      ),
    ]);
  }

  // Back substitution: z(i) = B'(i)⁻¹ (r'(i) - C(i) z(i+1)).
  for (let i: number = m - 1; i >= 0; --i) {
    const k: number = i + 1;
    const inv: Block = AutoMovieEngineMatrix2.inverse(pivots[i]!);
    for (let c: number = 0; c < d; ++c) {
      let s0: number = sides[i]![0][c]!;
      let s1: number = sides[i]![1][c]!;
      if (i + 1 < m) {
        const v: number = velocities[k + 1]![c]!;
        const a: number = accelerations[k + 1]![c]!;
        s0 -= C[i]![0][0] * v + C[i]![0][1] * a;
        s1 -= C[i]![1][0] * v + C[i]![1][1] * a;
      }
      velocities[k]![c] = inv[0][0] * s0 + inv[0][1] * s1;
      accelerations[k]![c] = inv[1][0] * s0 + inv[1][1] * s1;
    }
  }
  return { velocities, accelerations };
}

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

/*
 * A two-by-two matrix, rows first.
 */
type Block = [[number, number], [number, number]];

/*
 * The product of two blocks.
 */
function multiply(a: Block, b: Block): Block {
  return [
    [
      a[0][0] * b[0][0] + a[0][1] * b[1][0],
      a[0][0] * b[0][1] + a[0][1] * b[1][1],
    ],
    [
      a[1][0] * b[0][0] + a[1][1] * b[1][0],
      a[1][0] * b[0][1] + a[1][1] * b[1][1],
    ],
  ];
}

/*
 * The difference of two blocks.
 */
function subtract(a: Block, b: Block): Block {
  return [
    [a[0][0] - b[0][0], a[0][1] - b[0][1]],
    [a[1][0] - b[1][0], a[1][1] - b[1][1]],
  ];
}
