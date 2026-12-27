import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solveByOffsets } from "../test/solveByOffsets";
import { eliminateBlocks } from "./eliminateBlocks";
import { invertBlock } from "./invertBlock";
import { prepareElimination } from "./prepareElimination";

function matMul(a: ArrayLike<number>, b: ArrayLike<number>, n: number): Float64Array {
  const out: Float64Array = new Float64Array(n * n);
  for (let i: number = 0; i < n; ++i)
    for (let j: number = 0; j < n; ++j) {
      let sum: number = 0;
      for (let k: number = 0; k < n; ++k) sum += a[i * n + k]! * b[k * n + j]!;
      out[i * n + j] = sum;
    }
  return out;
}

function maxIdentityError(m: Float64Array, n: number): number {
  let worst: number = 0;
  for (let i: number = 0; i < n; ++i)
    for (let j: number = 0; j < n; ++j) {
      const err: number = Math.abs(m[i * n + j]! - (i === j ? 1 : 0));
      if (err > worst) worst = err;
    }
  return worst;
}

describe("invertBlock numerical and singularity hardening", (): void => {
  test("1x1 rejects zero, NaN, infinities, and reciprocal overflow while accepting scaled finite values", (): void => {
    for (const bad of [0, -0, Number.NaN, Infinity, -Infinity, 1e-320, -1e-320]) {
      const buf: Float64Array = Float64Array.of(bad);
      assert.equal(invertBlock(buf, 0, 1), false, `expected rejection for ${bad}`);
    }
    for (const good of [4, -0.25, 2 ** 500, -(2 ** -500), Number.MAX_VALUE, -1.7e308]) {
      const buf: Float64Array = Float64Array.of(good);
      assert.equal(invertBlock(buf, 0, 1), true, `expected acceptance for ${good}`);
      assert.ok(Math.abs(buf[0]! * good - 1) <= 4 * Number.EPSILON);
    }
  });

  test("rejects duplicate rows with binary64 pivot-cancellation noise in 2x2, 3x3, and one-node elimination", (): void => {
    // 1 - 49 * (1 / 49) = 1.1102230246251565e-16 in binary64, which naive non-zero pivot checks accept.
    const dup3: readonly number[] = [49, 1, 0, 49, 1, 0, 0, 0, 1];
    assert.equal(invertBlock(Float64Array.from(dup3), 0, 3), false);

    const dup2: readonly number[] = [49, 1, 49, 1];
    assert.equal(invertBlock(Float64Array.from(dup2), 0, 2), false);

    const scaledDup3: readonly number[] = [49, 1, 0, 98, 2, 0, 0, 0, 1];
    assert.equal(invertBlock(Float64Array.from(scaledDup3), 0, 3), false);

    // Enclosing one-node block solve must reject the singular block cleanly.
    const elim = prepareElimination([3], [false], []);
    const rhs: Float64Array = Float64Array.of(1, 2, 3);
    assert.equal(eliminateBlocks(elim, Float64Array.from(dup3), rhs), false);
  });

  test("rejects NaN, infinities, zero rows, and reciprocal overflow in multi-row blocks", (): void => {
    for (const [size, data] of [
      [2, [1, Number.NaN, 0, 1]],
      [2, [Infinity, 0, 0, 1]],
      [2, [0, 0, 1, 2]],
      [2, [1e-320, 0, 0, 1]],
      [3, [1, 0, 0, 0, -Infinity, 0, 0, 0, 1]],
      [3, [1, 0, 0, 0, Number.NaN, 0, 0, 0, 1]],
      [3, [0, 0, 0, 0, 1, 0, 0, 0, 1]],
      [3, [1e-320, 0, 0, 0, 1, 0, 0, 0, 1]],
    ] as const) {
      assert.equal(invertBlock(Float64Array.from(data), 0, size), false);
    }
  });

  test("inverts extreme diagonal scaling, row swaps, nonzero offsets, and dirty scratch accurately", (): void => {
    const cases: readonly (readonly [number, readonly number[], number])[] = [
      [3, [0, 2, 1, 5, 0, -1, 1, 3, 4], 1e-13],
      [3, [2 ** 500, 0, 0, 0, 2 ** 500, 0, 0, 0, 2 ** 500], 1e-14],
      [3, [2 ** -500, 0, 0, 0, 2 ** -500, 0, 0, 0, 2 ** -500], 1e-14],
      [3, [1, 0, 0, 0, 1, 0, 0, 0, 2 ** -39], 1e-12],
      [3, [1, 0, 0, 0, 1, 0, 0, 0, 2 ** -41], 1e-12],
    ];
    const dirtyScratch: Float64Array = new Float64Array(72).fill(Number.NaN);
    for (const [size, matrix, tol] of cases) {
      const sentinel: number = 987654321;
      const padded: Float64Array = new Float64Array(size * size + 4).fill(sentinel);
      padded.set(matrix, 2);
      assert.equal(invertBlock(padded, 2, size, dirtyScratch), true);
      assert.equal(padded[0], sentinel);
      assert.equal(padded[1], sentinel);
      assert.equal(padded[size * size + 2], sentinel);
      assert.equal(padded[size * size + 3], sentinel);
      const inv: Float64Array = padded.subarray(2, 2 + size * size);
      assert.ok(maxIdentityError(matMul(matrix, inv, size), size) <= tol);
      assert.ok(maxIdentityError(matMul(inv, matrix, size), size) <= tol);
    }
    // Undersized scratch falls back cleanly without corrupting the result.
    const small: Float64Array = Float64Array.of(0, 1, 2, 3);
    const orig: Float64Array = small.slice();
    assert.equal(invertBlock(small, 0, 2, new Float64Array(1)), true);
    assert.ok(maxIdentityError(matMul(orig, small, 2), 2) <= 1e-14);
  });

  test("rejects exact rank-deficient A = [[1,1,0],[1,1+d,1],[2,2+d,1]] and accepts column-scaled [[2^-50,1],[2^-50,-1]]", (): void => {
    const d: number = 2 ** -40;
    const rows: readonly (readonly [number, number, number])[] = [
      [1, 1, 0],
      [1, 1 + d, 1],
      [2, 2 + d, 1],
    ];
    const perms: readonly (readonly [number, number, number])[] = [
      [0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0],
    ];
    const dirtyBig: Float64Array = new Float64Array(200).fill(Number.NaN);
    for (const [p0, p1, p2] of perms) {
      const mat: Float64Array = Float64Array.of(
        ...rows[p0]!,
        ...rows[p1]!,
        ...rows[p2]!,
      );
      assert.equal(invertBlock(mat, 0, 3, dirtyBig), false, `rank-deficient perm [${p0},${p1},${p2}] must fail`);
    }
    // blockdiag(A, 1) with dirty oversized scratch must also return false.
    const block4: Float64Array = Float64Array.of(
      1, 1, 0, 0,
      1, 1 + d, 1, 0,
      2, 2 + d, 1, 0,
      0, 0, 0, 1,
    );
    assert.equal(invertBlock(block4, 0, 4, dirtyBig), false);

    // One-node eliminateBlocks with inconsistent b = [0, 0, 1] must return false on both flat and map paths.
    const elim = prepareElimination([3], [false], []);
    const aFlat: Float64Array = Float64Array.of(1, 1, 0, 1, 1 + d, 1, 2, 2 + d, 1);
    assert.equal(eliminateBlocks(elim, aFlat.slice(), Float64Array.of(0, 0, 1)), false);
    const mapOnly = {
      sizes: elim.sizes,
      starts: elim.starts,
      unknowns: elim.unknowns,
      order: elim.order,
      later: elim.later,
      offsets: elim.offsets,
      numbers: elim.numbers,
      work: elim.work,
    };
    assert.equal(solveByOffsets(mapOnly, aFlat.slice(), Float64Array.of(0, 0, 1)), false);

    // Column-scaled nonsingular 2x2 [[2^-50, 1], [2^-50, -1]] has exact inverse [[2^49, 2^49], [0.5, -0.5]].
    const colScaled: readonly number[] = [2 ** -50, 1, 2 ** -50, -1];
    const invBuf: Float64Array = Float64Array.from(colScaled);
    assert.equal(invertBlock(invBuf, 0, 2, dirtyBig), true);
    assert.ok(maxIdentityError(matMul(colScaled, invBuf, 2), 2) <= 4 * Number.EPSILON);
    assert.ok(maxIdentityError(matMul(invBuf, colScaled, 2), 2) <= 4 * Number.EPSILON);
  });
});
