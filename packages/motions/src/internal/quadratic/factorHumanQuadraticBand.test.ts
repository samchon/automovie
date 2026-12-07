import {
  assert,
  describe,
  test,
} from "../../../../../test/src/support/unit";
import { factorHumanQuadraticBand } from "./factorHumanQuadraticBand";
import { prepareHumanQuadraticSystem } from "./prepareHumanQuadraticSystem";

describe("factorHumanQuadraticBand", () => {
  test("writes the bidiagonal factor and its forward rows in place", () => {
    const matrix = prepareHumanQuadraticSystem(
      {
        n: 3,
        band: 1,
        p: [Float64Array.of(4, 2), Float64Array.of(5, 2), Float64Array.of(5)],
      },
      0,
    )();
    assert.equal(factorHumanQuadraticBand(matrix), matrix);
    assert.deepEqual(matrix.system, [
      Float64Array.of(2, 1),
      Float64Array.of(2, 1),
      Float64Array.of(2),
    ]);
    assert.deepEqual(matrix.forward, Float64Array.of(1, 1));
  });

  test("keeps signed-zero arithmetic after the workspace is rebuilt", () => {
    const reset = prepareHumanQuadraticSystem(
      {
        n: 3,
        band: 2,
        p: [
          Float64Array.of(4, -2, 0),
          Float64Array.of(5, -0),
          Float64Array.of(3),
        ],
      },
      0,
    );
    const matrix = reset();
    // The pivot at column one subtracts (-1) times +0 from -0.
    assert.equal(factorHumanQuadraticBand(matrix).system[1]![1], 0);
    assert.equal(factorHumanQuadraticBand(reset(matrix)).system[1]![1], 0);
    assert.deepEqual(matrix.forward, Float64Array.of(-1, 0, 0));

    const { n, band, system, forward, forwardStart } = reset();
    const assembled = { n, band, system, forward, forwardStart };
    assert.equal(factorHumanQuadraticBand(assembled).system[1]![1], 0);
  });

  test("uses the dependent pivot only when the caller asks for it", () => {
    const reset = prepareHumanQuadraticSystem(
      { n: 2, band: 1, p: [Float64Array.of(1, 1), Float64Array.of(1)] },
      0,
    );
    const floored: number = factorHumanQuadraticBand(reset()).system[1]![0]!;
    assert.ok(Math.abs(floored / 1e-150 - 1) <= 1e-12);
    assert.equal(factorHumanQuadraticBand(reset(), 1e-12).system[1]![0], 1e32);
  });

  test("recovers noncontiguous terms from a chosen pentadiagonal factor", () => {
    expectUpper(
      [
        [2, 0, -1, 0, 0],
        [0, 2, 1, 0, 0],
        [0, 0, 2, -1, 1],
        [0, 0, 0, 2, 0],
        [0, 0, 0, 0, 2],
      ],
      2,
    );
  });

  test("recovers a wide contiguous run after a leading zero", () => {
    const width: number = 27;
    const upper: number[][] = Array.from({ length: width }, (_, i): number[] =>
      Array.from({ length: width }, (_, j): number => {
        if (i > j || (i === 0 && j === 1)) return 0;
        if (i === j) return 4;
        return (i + j) % 2 === 0 ? 0.5 : -0.75;
      }),
    );
    expectUpper(upper, width - 1);
  });

  test("reuses workspace scratch (initial, offsets, terms) bit-identically across dependent, overflow and normal refactors", () => {
    const reset = prepareHumanQuadraticSystem(
      {
        n: 6,
        band: 4,
        p: [
          Float64Array.of(9, 1, 0.5, -0.25, 0.5),
          Float64Array.of(10, -0.5, 0.75, 0.25, -0.5),
          Float64Array.of(11, 0.25, -0.5, 0.5),
          Float64Array.of(12, 0.5, -0.25),
          Float64Array.of(13, 0.75),
          Float64Array.of(14),
        ],
      },
      0,
    );
    const freshRef = factorHumanQuadraticBand(reset());
    const freshNoFlag = factorHumanQuadraticBand({
      ...reset(),
      mayHaveNegativeZero: undefined,
    });
    for (let i: number = 0; i < freshRef.n; ++i)
      for (let j: number = 0; j < freshRef.system[i]!.length; ++j)
        assert.ok(
          Object.is(freshRef.system[i]![j], freshNoFlag.system[i]![j]),
          `mayHaveNegativeZero flag parity at [${i}][${j}]`,
        );

    // Factor with `dependent` (populates `initial`), then poison with overflow/NaN,
    // then reset in place and refactor cleanly: must match freshRef bit-for-bit.
    const workspace = reset();
    factorHumanQuadraticBand(workspace, 1e-12);
    assert.ok(workspace.initial !== undefined);
    assert.ok(workspace.offsets !== undefined);
    assert.ok(workspace.terms !== undefined);

    // Exercise the nonfinite overflow branch on the same workspace.
    workspace.system[0]![0] = 1e-300;
    workspace.system[0]![1] = 1e200;
    workspace.system[0]![2] = -1e200;
    factorHumanQuadraticBand(workspace);
    assert.ok(!(Math.abs(workspace.system[0]![1]!) < Infinity));

    // Reset and refactor on the reused workspace.
    reset(workspace);
    factorHumanQuadraticBand(workspace);
    for (let i: number = 0; i < freshRef.n; ++i)
      for (let j: number = 0; j < freshRef.system[i]!.length; ++j)
        assert.ok(
          Object.is(workspace.system[i]![j], freshRef.system[i]![j]),
          `reused system[${i}][${j}]`,
        );
    for (let i: number = 0; i < freshRef.forward.length; ++i)
      assert.ok(
        Object.is(workspace.forward[i], freshRef.forward[i]),
        `reused forward[${i}]`,
      );
  });
});

/** A known positive triangular factor gives the unique factor of its Gram matrix. */
function expectUpper(upper: readonly (readonly number[])[], band: number): void {
  const n: number = upper.length;
  const p: Float64Array[] = upper.map((_, i): Float64Array =>
    Float64Array.from({ length: Math.min(n - i, band + 1) }, (_, d): number => {
      let value: number = 0;
      for (let t: number = 0; t <= i; ++t)
        value += upper[t]![i]! * upper[t]![i + d]!;
      return value;
    }),
  );
  const factor = factorHumanQuadraticBand(
    prepareHumanQuadraticSystem({ n, band, p }, 0)(),
  );
  assert.deepEqual(
    factor.system,
    upper.map((row, i) => Float64Array.from(row.slice(i, i + band + 1))),
  );
  assert.deepEqual(
    factor.forward,
    Float64Array.from(upper.flatMap((_, i): number[] =>
      upper.slice(Math.max(0, i - band), i).map((row) => row[i]!),
    )),
  );
}
