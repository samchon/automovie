import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieAffineBoxBound } from "@automovie/interface";

import { computeReachableRecoveryChartBox } from "./computeReachableRecoveryChartBox";

test("rounds a reachable dyadic midpoint outwards and admits equality at the exact tolerance", (): void => {
  const step: number = Number.EPSILON;
  const input: IAutoMovieAffineBoxBound.IInput = {
    constantMm: [1, 0, 0],
    lowerMm: [1, 0, 0],
    upperMm: [1, 0, 0],
    terms: [{ id: 0, weight: step / 2 }],
    targetMm: [1, 0, 0],
    toleranceMm: step / 2,
  };

  // The exact singleton lies halfway between adjacent binary64 coordinates.
  const equal = computeReachableRecoveryChartBox(input);
  assert.deepEqual(equal.lowerMm, [1, 0, 0]);
  assert.deepEqual(equal.upperMm, [1 + step, 0, 0]);
  assert.equal(equal.minimumDistanceMm, step / 2);
  assert.equal(equal.infeasibleAtTolerance, false);

  const outside = computeReachableRecoveryChartBox({
    ...input,
    targetMm: [1 - step, 0, 0],
  });
  assert.equal(outside.minimumDistanceMm, 3 * step / 2);
  assert.equal(outside.infeasibleAtTolerance, true);
});

test("bounds signed affine rows and refuses out-of-domain controls", (): void => {
  const bound: typeof computeReachableRecoveryChartBox =
    computeReachableRecoveryChartBox;
  const base: IAutoMovieAffineBoxBound.IInput = {
    constantMm: [0, 0, 0],
    terms: [{ id: 0, weight: 1 }],
    lowerMm: [-1, -1, -1],
    upperMm: [1, 1, 1],
    targetMm: [0, 0, 0],
    toleranceMm: 1,
  };
  const signed: IAutoMovieAffineBoxBound.IInput = {
    ...base,
    terms: [
      { id: 0, weight: 1 },
      { id: 0, weight: -1 },
      { id: 1, weight: -1 },
    ],
    targetMm: [2, 0, 0],
  };
  const equal: IAutoMovieAffineBoxBound.IResult = bound(signed);
  const outside: IAutoMovieAffineBoxBound.IResult = bound({
    ...signed,
    targetMm: [2.5, 0, 0],
  });
  assert.equal(
    equal.terms === 2 &&
      nclose(equal.weightSum, -1, 0) &&
      nclose(equal.absoluteWeightSum, 1, 0) &&
      equal.lowerMm.every((value) => nclose(value, -1, 0)) &&
      equal.upperMm.every((value) => nclose(value, 1, 0)) &&
      nclose(equal.minimumDistanceMm, 1, 0) &&
      !equal.infeasibleAtTolerance &&
      nclose(outside.minimumDistanceMm, 1.5, 0) &&
      outside.infeasibleAtTolerance,
    true,
    "a canceled control remains counted and equality passes",
  );
  const { findings, ...assumed }: IAutoMovieAffineBoxBound.IResult = bound({ ...signed, toleranceMm: 0 });
  assert.deepStrictEqual(assumed, equal, "a tolerance without a meaning is one millimetre");
  assert.deepStrictEqual(findings?.map((finding) => finding.path), ["$input.toleranceMm"]);

  const cases: readonly [
    string,
    Partial<IAutoMovieAffineBoxBound.IInput>,
    string,
  ][] = [
    ["reversed interval", { lowerMm: [2, -1, -1] }, "An ordered box"],
    [
      "negative id",
      { terms: [{ id: -1, weight: 1 }] },
      "Nonnegative control IDs",
    ],
  ];
  const missed = cases.flatMap(([label, input, message]) => {
    try {
      const result: IAutoMovieAffineBoxBound.IResult = bound({
        ...base,
        ...input,
      });
      return [
        `${label}: accepted ${result.minimumDistanceMm}/${result.absoluteWeightSum}`,
      ];
    } catch (cause) {
      return cause instanceof Error && cause.message.includes(message)
        ? []
        : [`${label}: ${String(cause)}`];
    }
  });
  assert.deepStrictEqual(
    missed,
    [],
    "refuse invalid affine rows from the owning check",
  );
});
