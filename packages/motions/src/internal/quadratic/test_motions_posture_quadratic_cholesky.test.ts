import { assert } from "../../../../../test/src/support/unit";

import { factorHumanQuadraticBand } from "./factorHumanQuadraticBand";
import { nclose } from "../../../../../test/src/features/internal/nclose";

export function test_motions_posture_quadratic_cholesky(): void {
  // 1. A tridiagonal matrix.
  const tridiagonal: IFactor = banded(
    [
      [4, 2, 0],
      [2, 5, 2],
      [0, 2, 5],
    ],
    1,
  );
  const factored: IFactor = factorHumanQuadraticBand(tridiagonal);
  assert.ok(factored === tridiagonal, "the factor overwrites its matrix");
  assert.deepEqual(
    factored.system.map((row: Float64Array): number[] => [...row]),
    [[2, 1], [2, 1], [2]],
    "the bidiagonal factor",
  );

  // 2. A pentadiagonal matrix.
  const u: number[][] = [
    [2, 1, -1, 0, 0],
    [0, 3, 1, 2, 0],
    [0, 0, 1, -2, 1],
    [0, 0, 0, 2, 1],
    [0, 0, 0, 0, 3],
  ];
  const band: number = 2;
  const penta: IFactor = factorHumanQuadraticBand(banded(gram(u), band));
  assert.ok(
    penta.system.every((row: Float64Array, i: number): boolean => row.every((v: number, j: number): boolean => nclose(v, u[i]![i + j]!, ROUNDING))),
    "the chosen factor comes back",
  );
  assert.ok(
    u.every((_: number[], i: number): boolean => {
    const first: number = Math.max(0, i - band);
    return Array.from({ length: i - first }, (__: unknown, a: number): number => first + a).every((t: number): boolean => penta.forward[penta.forwardStart[i]! + t - first] ===
        penta.system[t]![i - t]);
}),
    "each forward row copies its column of the band",
  );

  // 3. A dependent row.
  const singular: number[][] = [
    [1, 1],
    [1, 1],
  ];
  const floored: number = factorHumanQuadraticBand(banded(singular, 1))
    .system[1]![0]!;
  assert.ok(
    nclose(floored / 1e-150, 1, ROUNDING) &&
    factorHumanQuadraticBand(banded(singular, 1), 1e-12).system[1]![0] === 1e32,
    "the floor and the dependent pivot",
  );

  // 4. Zeros inside the band.
  const sparse: number[][] = gram([
    [1.1, 0, 0.3, 0, 0, 0],
    [0, 1.7, 0, -0.2, 0, 0],
    [0, 0, 0.9, 0, 0.6, 0],
    [0, 0, 0, 1.3, 0, 0],
    [0, 0, 0, 0, 2.1, -0.7],
    [0, 0, 0, 0, 0, 0.8],
  ]);
  const wide: number = 3;
  const skipped: IFactor = factorHumanQuadraticBand(banded(sparse, wide));
  const full: number[][] = recurrence(sparse, wide);
  assert.ok(
    skipped.system.every((row: Float64Array, i: number): boolean => row.every((v: number, j: number): boolean => Object.is(v, full[i]![i + j]!))),
    "the factor is the full recurrence's to the bit",
  );
  assert.ok(
    Object.is(factorHumanQuadraticBand(banded([
    [4, -2, 0],
    [-2, 5, -0],
    [0, -0, 3],
], 2)).system[1]![1], 0),
    "a -0 entry of zero terms factors to +0",
  );

  // 5. A contiguous run that starts after a zero in the band.
  const width: number = 28;
  const contiguous: number[][] = Array.from(
    { length: width },
    (_: unknown, i: number): number[] =>
      Array.from({ length: width }, (__: unknown, j: number): number => {
        if (i === j) return width + i / width;
        if (i + j === 1) return 0;
        return (i + j) % 2 === 0 ? 0.5 : -0.75;
      }),
  );
  const updated: IFactor = factorHumanQuadraticBand(
    banded(contiguous, width - 1),
  );
  const expected: number[][] = recurrence(contiguous, width - 1);
  assert.ok(
    updated.system.every((row: Float64Array, i: number): boolean => row.every((value: number, j: number): boolean => Object.is(value, expected[i]![i + j]!) &&
    (j === 0 ||
        Object.is(value, updated.forward[updated.forwardStart[i + j]! + i])))),
    "wide contiguous updates match both copies of the full recurrence",
  );
}

/** Rounding of a five-row banded factor of small integers. */
const ROUNDING: number = 1e-12;

/** The factor storage `factorHumanQuadraticBand` overwrites in place. */
type IFactor = Parameters<typeof factorHumanQuadraticBand>[0];

/**
 * The upper band of a dense symmetric matrix in the factor's storage: row i
 * holds K(i, i + j) at j, `min(band + 1, n − i)` entries, and the forward rows
 * hold `min(band, i)` entries each.
 */
function banded(dense: readonly (readonly number[])[], band: number): IFactor {
  const n: number = dense.length;
  const forwardStart: Float64Array = new Float64Array(n + 1);
  let entries: number = 0;
  for (let i: number = 0; i < n; ++i) {
    forwardStart[i] = entries;
    entries += Math.min(band, i);
  }
  forwardStart[n] = entries;
  return {
    n,
    band,
    system: dense.map((row: readonly number[], i: number): Float64Array =>
      new Float64Array(Math.min(band + 1, n - i)).map(
        (_: number, j: number): number => row[i + j]!,
      ),
    ),
    forward: new Float64Array(entries),
    forwardStart,
  };
}

/**
 * The upper factor by the textbook triangular recurrence over every term of the
 * band, in increasing t, as dense rows: the bits the factor must give.
 */
function recurrence(
  dense: readonly (readonly number[])[],
  band: number,
): number[][] {
  const n: number = dense.length;
  const u: number[][] = dense.map((row: readonly number[]): number[] => [
    ...row,
  ]);
  for (let i: number = 0; i < n; ++i)
    for (let j: number = Math.max(0, i - band); j <= i; ++j) {
      let v: number = dense[j]![i]!;
      for (let t: number = Math.max(0, i - band); t < j; ++t)
        v -= u[t]![i]! * u[t]![j]!;
      u[j]![i] = i === j ? Math.sqrt(Math.max(v, 1e-300)) : v / u[j]![j]!;
    }
  return u;
}

/** UᵀU of a dense upper-triangular U. */
function gram(u: readonly (readonly number[])[]): number[][] {
  return u.map((_: readonly number[], i: number): number[] =>
    u.map((__: readonly number[], j: number): number =>
      u.reduce(
        (sum: number, row: readonly number[]): number =>
          sum + row[i]! * row[j]!,
        0,
      ),
    ),
  );
}
