import type { IAutoMovieAffineBoxBound } from "@automovie/interface";
import { AutoMovieRecoveryObservation } from "@automovie/recovery";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/predicates";

/**
 * Bound admitted affine rows and reject rows outside their domain.
 *
 * Scenarios:
 *
 * 1. Signed and canceled weights retain the exact inclusive tolerance result.
 * 2. A reversed box, a zero tolerance, an exhausted raw term budget and a negative
 *    control ordinal throw before conversion.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify signed rows, cancellation and term admission as independent decisions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public Recovery operation on typed row records and observes the exact tolerance decision, outward views and owner messages for out-of-domain rows.
 * @evidence contracts/development/testing.md#independent-expectations The canceled ID contributes zero and the remaining coefficient of minus one maps [-1, 1] onto [-1, 1]. Targets at 2 and 2.5 have distances 1 and 1.5.
 */
export function test_recovery_observation_affine_box_bound(): void {
  const bound: typeof AutoMovieRecoveryObservation.computeReachableChartBox =
    AutoMovieRecoveryObservation.computeReachableChartBox;
  const base: IAutoMovieAffineBoxBound.IInput = {
    constantMm: [0, 0, 0],
    terms: [{ id: 0, weight: 1 }],
    lowerMm: [-1, -1, -1],
    upperMm: [1, 1, 1],
    targetMm: [0, 0, 0],
    toleranceMm: 1,
    maxTerms: 4,
  };
  const signed: IAutoMovieAffineBoxBound.IInput = {
    ...base,
    terms: [
      { id: 0, weight: 1 },
      { id: 0, weight: -1 },
      { id: 1, weight: -1 },
    ],
    targetMm: [2, 0, 0],
    maxTerms: 3,
  };
  const equal: IAutoMovieAffineBoxBound.IResult = bound(signed);
  const outside: IAutoMovieAffineBoxBound.IResult = bound({
    ...signed,
    targetMm: [2.5, 0, 0],
  });
  TestValidator.predicate(
    "a canceled control remains counted and equality passes",
    equal.terms === 2 &&
      nclose(equal.weightSum, -1, 0) &&
      nclose(equal.absoluteWeightSum, 1, 0) &&
      equal.lowerMm.every((value) => nclose(value, -1, 0)) &&
      equal.upperMm.every((value) => nclose(value, 1, 0)) &&
      nclose(equal.minimumDistanceMm, 1, 0) &&
      !equal.infeasibleAtTolerance &&
      nclose(outside.minimumDistanceMm, 1.5, 0) &&
      outside.infeasibleAtTolerance,
  );

  const cases: readonly [
    string,
    Partial<IAutoMovieAffineBoxBound.IInput>,
    string,
  ][] = [
    ["reversed interval", { lowerMm: [2, -1, -1] }, "An ordered box"],
    ["raw term count", { terms: signed.terms, maxTerms: 2 }, "An ordered box"],
    ["zero tolerance", { toleranceMm: 0 }, "An ordered box"],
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
  TestValidator.equals(
    "refuse invalid affine rows from the owning check",
    missed,
    [],
  );
}
