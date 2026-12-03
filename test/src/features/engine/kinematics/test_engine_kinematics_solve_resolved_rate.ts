import {
  AutoMovieEngineKinematics,
  type AutoMovieEngineKinematicsTypes,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { failureType } from "../../internal/failureType";
import { nclose } from "../../internal/nclose";

/**
 * Square instantaneous differential kinematics with physical row units.
 *
 * Scenarios:
 *
 * 1. An upper-triangular three-coordinate equality has rate (3,-2,1). Its infinity
 *    condition is 93/20, from the hand-written inverse rows (1/2,-1/8,3/20),
 *    (0,1/4,-1/10), (0,0,1/5).
 * 2. A metre task row and radian task row give rate (3,-2) rad/s. Converting them
 *    to millimetres/milliradians while converting their physical row scales
 *    preserves that rate and condition 4. The scaled first column forces a row
 *    swap on this successful solve.
 * 3. For 3*qdot=1, binary64 qdot is 1/3. Its true stored-value residual is -2^-54,
 *    inverse defect 2^-54 and both backward errors 2^-55. These nonzero
 *    expectations detect fabricated zero diagnostics.
 * 4. Distinguish unsupported input, singular pivots, and finite input whose row
 *    scaling, solution or diagnostic arithmetic cannot be represented.
 * 5. Inputs stay unchanged and editing returned arrays cannot affect a later solve
 *    of the same physical equality.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers physical row scaling, compensated residual reports, finite admission, unrepresentable arithmetic and result ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares fixed physical row scales and solves explicit square equalities, unit conversions, malformed data, and values that overflow or underflow during computation. It edits one result and re-runs the original equality.
 * @evidence contracts/development/testing.md#independent-expectations The upper triangular inverse gives condition 93/20 and the mixed rows give (3, -2) at either scale. The stored binary64 third has residual -2^-54. Hand-picked extreme ratios separate invalid input, lost finite arithmetic and singular pivots.
 */
export function test_engine_kinematics_solve_resolved_rate(): void {
  const matrix: number[][] = [
    [2, 1, -1],
    [0, 4, 2],
    [0, 0, 5],
  ];
  const right: number[] = [3, -6, 5];
  const scale: number[] = [1, 1, 1];
  const solveTriangular = AutoMovieEngineKinematics.prepareSolveResolvedRate(scale);
  const solveWithoutScales = AutoMovieEngineKinematics.prepareSolveResolvedRate([]);
  const solveHalfScale = AutoMovieEngineKinematics.prepareSolveResolvedRate([0.5]);
  const solveDoubleScale = AutoMovieEngineKinematics.prepareSolveResolvedRate([2]);
  const solveSingle = AutoMovieEngineKinematics.prepareSolveResolvedRate([1]);
  const solvePair = AutoMovieEngineKinematics.prepareSolveResolvedRate([1, 1]);
  const triangular: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates(
      "triangular",
      solveTriangular(matrix, right),
      [3, -2, 1],
    );
  TestValidator.predicate(
    "triangular hand-derived condition",
    nclose(triangular.conditionEstimate, 93 / 20, 1e-12),
  );
  expectZeros("triangular original residual", triangular.residual);
  expectZeros("triangular scaled residual", triangular.scaledResidual);

  const mixed: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates(
      "metres and radians",
      AutoMovieEngineKinematics.prepareSolveResolvedRate([2, 1])(
        [
          [1, 2],
          [3, -1],
        ],
        [-1, 11],
      ),
      [3, -2],
    );
  const converted: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates(
      "millimetres and milliradians",
      AutoMovieEngineKinematics.prepareSolveResolvedRate([2000, 1000])(
        [
          [1000, 2000],
          [3000, -1000],
        ],
        [-1000, 11000],
      ),
      [3, -2],
    );
  for (const result of [mixed, converted]) {
    TestValidator.predicate(
      "physical row scaling preserves condition",
      nclose(result.conditionEstimate, 4, 1e-12),
    );
    expectZeros("mixed original residual", result.residual);
    expectZeros("mixed scaled residual", result.scaledResidual);
    TestValidator.predicate(
      "finite small backward errors",
      nclose(result.componentwiseBackwardError, 0, 1e-12) &&
        nclose(result.normwiseBackwardError, 0, 1e-12),
    );
  }

  const third: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates(
      "stored binary64 third",
      solveSingle([[3]], [1]),
      [1 / 3],
    );
  TestValidator.predicate(
    "third retains actual original residual",
    nclose(third.residual[0]!, -(2 ** -54), 0),
  );
  TestValidator.predicate(
    "third retains actual scaled residual",
    nclose(third.scaledResidual[0]!, -(2 ** -54), 0),
  );
  TestValidator.predicate(
    "third inverse defect is not fabricated zero",
    nclose(third.inverseDefect, 2 ** -54, 0),
  );
  TestValidator.predicate(
    "third componentwise backward error",
    nclose(third.componentwiseBackwardError, 2 ** -55, 0),
  );
  TestValidator.predicate(
    "third normwise backward error",
    nclose(third.normwiseBackwardError, 2 ** -55, 0),
  );

  TestValidator.equals(
    "dependent rows refuse without a unique rate",
    failureType(
      solvePair(
        [
          [1, 2],
          [2, 4],
        ],
        [3, 6],
      ),
    ),
    "singular",
  );
  TestValidator.equals(
    "zero task cannot manufacture a zero rate",
    failureType(solveSingle([[0]], [0])),
    "singular",
  );
  TestValidator.equals(
    "empty relation is unsupported",
    failureType(solveWithoutScales([], [])),
    "unsupported",
  );
  TestValidator.equals(
    "rectangular relation is unsupported",
    failureType(
      solvePair(
        [
          [1, 0, 0],
          [0, 1, 0],
        ],
        [1, 1],
      ),
    ),
    "unsupported",
  );
  TestValidator.equals(
    "RHS dimension mismatch",
    failureType(solveSingle([[1]], [])),
    "unsupported",
  );
  TestValidator.equals(
    "scale dimension mismatch",
    failureType(solveWithoutScales([[1]], [1])),
    "unsupported",
  );
  const invalidScales: readonly number[] = [0, -1];
  for (const invalid of invalidScales)
    TestValidator.equals(
      `invalid physical scale ${invalid}`,
      failureType(
        AutoMovieEngineKinematics.prepareSolveResolvedRate([invalid])(
          [[1]],
          [1],
        ),
      ),
      "unsupported",
    );
  for (const [label, rows, rate, solve] of [
    ["scaled coefficient overflows", [[Number.MAX_VALUE]], [1], solveHalfScale],
    ["scaled goal overflows", [[1]], [Number.MAX_VALUE], solveHalfScale],
    ["scaled coefficient underflows", [[Number.MIN_VALUE]], [1], solveDoubleScale],
    ["scaled goal underflows", [[1]], [Number.MIN_VALUE], solveDoubleScale],
    ["velocity overflows", [[1e-308]], [10], solveSingle],
    [
      "residual magnitude overflows",
      [[Number.MAX_VALUE]],
      [Number.MAX_VALUE],
      solveSingle,
    ],
  ] as const)
    TestValidator.equals(label, failureType(solve(rows, rate)), "unrepresentable");

  triangular.velocity[0] = 99;
  triangular.residual[0] = 99;
  triangular.scaledResidual[0] = 99;
  const fresh: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved =
    expectRates(
      "fresh result",
      solveTriangular(matrix, right),
      [3, -2, 1],
    );
  expectZeros("fresh original residual", fresh.residual);
  expectZeros("fresh scaled residual", fresh.scaledResidual);
  TestValidator.predicate(
    "input rows RHS and scales are unchanged",
    matrix.length === 3 &&
      matrix.every(
        (row: number[], index: number): boolean =>
          row.length === 3 &&
          row.every((value: number, column: number): boolean =>
            nclose(
              value,
              [
                [2, 1, -1],
                [0, 4, 2],
                [0, 0, 5],
              ][index]![column]!,
              0,
            ),
          ),
      ) &&
      right.every((value: number, index: number): boolean =>
        nclose(value, [3, -6, 5][index]!, 0),
      ) &&
      scale.every((value: number): boolean => nclose(value, 1, 0)),
  );
}

/**
 * Require an actual solved outcome and compare rates to the hand-derived
 * vector.
 */
function expectRates(
  label: string,
  result: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateResult,
  expected: readonly number[],
): AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateSolved {
  if (!result.success)
    throw new Error(`${label}: expected solved, got ${result.type}`);
  TestValidator.equals(
    `${label}: coordinate count`,
    result.velocity.length,
    expected.length,
  );
  TestValidator.equals(
    `${label}: original residual count`,
    result.residual.length,
    expected.length,
  );
  TestValidator.equals(
    `${label}: scaled residual count`,
    result.scaledResidual.length,
    expected.length,
  );
  for (let index: number = 0; index < expected.length; ++index)
    TestValidator.predicate(
      `${label}: coordinate ${index}`,
      nclose(result.velocity[index]!, expected[index]!, 1e-12),
    );
  return result;
}

/**
 * A zero residual uses the row's own finite units, without borrowing another
 * solver.
 */
function expectZeros(label: string, values: readonly number[]): void {
  for (let index: number = 0; index < values.length; ++index)
    TestValidator.predicate(
      `${label}: row ${index}`,
      nclose(values[index]!, 0, 1e-12),
    );
}
