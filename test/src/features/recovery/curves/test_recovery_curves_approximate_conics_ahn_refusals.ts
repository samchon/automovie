import type {
  AutoMovieVector2Tuple,
  IAutoMovieConicApproximation,
  IAutoMoviePlanarCurveSource,
  IAutoMovieRegisteredConicArc,
} from "@automovie/interface";
import { AutoMovieRecoveryConicApproximation } from "@automovie/recovery";
import { TestValidator } from "@nestia/e2e";

import { RecoveryConicSources } from "../../internal/RecoveryConicSources";
import { nclose } from "../../internal/nclose";

/**
 * The Ahn adaptation is deterministic and refuses honestly.
 *
 * Scenarios:
 *
 * 1. Repeated calls give the same status, arcs, queries and weights, and leave the
 *    options and source breaks unchanged.
 * 2. Out-of-range budgets, a break outside the domain and a throwing callback
 *    refuse without default geometry.
 * 3. An unsplit inflection under a one-arc budget refuses as budget exhausted.
 * 4. A usable line followed by a stationary interval retains one arc in a partial
 *    fit. Every complete or partial fit has a first arc.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names deterministic fits, admission refusal, callback failure and exhaustion.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the public fitting algorithms on a deterministic convex chart, out-of-range work limits, failing evaluations and an unresolved inflection.
 * @evidence contracts/development/testing.md#independent-expectations The fixture supplies the invalid budgets and break. A refused result has no independently evaluable arc, sampled error or certificate.
 */
export function test_recovery_curves_approximate_conics_ahn_refusals(): void {
  const options: IAutoMovieConicApproximation.IOptions =
    RecoveryConicSources.options();

  const before: string = JSON.stringify(options);
  const cubic: IAutoMoviePlanarCurveSource = RecoveryConicSources.cubic;
  const convex: IAutoMoviePlanarCurveSource = RecoveryConicSources.convex;
  const fitted: IAutoMovieConicApproximation.IResult =
    AutoMovieRecoveryConicApproximation.approximateAhn(convex, options);
  const repeated: IAutoMovieConicApproximation.IResult =
    AutoMovieRecoveryConicApproximation.approximateAhn(convex, options);
  TestValidator.equals(
    "deterministic status",
    repeated.success ? repeated.type : "refused",
    fitted.success ? fitted.type : "refused",
  );
  TestValidator.equals(
    "deterministic count",
    repeated.arcs.length,
    fitted.arcs.length,
  );
  TestValidator.equals(
    "deterministic source queries",
    repeated.queries,
    fitted.queries,
  );
  for (const [i, arc] of repeated.arcs.entries())
    TestValidator.predicate(
      "deterministic weights",
      nclose(arc.weight, fitted.arcs[i]!.weight, 0),
    );
  TestValidator.equals("options not mutated", JSON.stringify(options), before);
  TestValidator.equals("source breaks not mutated", cubic.breaks, [0]);

  // Invalid contracts and inadequate budgets must not return default geometry.
  for (const invalid of [
    { ...options, maximumArcs: 0 },
    { ...options, maximumDepth: 0 },
    { ...options, maximumDepth: 53 },
    { ...options, toleranceMm: 0 },
  ]) {
    const refusal: IAutoMovieConicApproximation.IResult =
      AutoMovieRecoveryConicApproximation.approximateAhn(convex, invalid);
    TestValidator.equals(
      "invalid admission",
      refusal.success ? refusal.type : "refused",
      "refused",
    );
    TestValidator.equals("admission invokes no callbacks", refusal.queries, 0);
  }
  const outsideBreak: IAutoMovieConicApproximation.IResult =
    AutoMovieRecoveryConicApproximation.approximateAhn(
      { ...convex, breaks: [convex.domain.end] },
      options,
    );
  TestValidator.predicate(
    "a break outside the source domain refuses before sampling",
    !outsideBreak.success && outsideBreak.queries === 0,
  );
  const throwing: IAutoMovieConicApproximation.IResult =
    AutoMovieRecoveryConicApproximation.approximateAhn(
      {
        ...convex,
        evaluate: (_t: number): Readonly<AutoMovieVector2Tuple> => {
          throw new Error("Source acquisition failed");
        },
      },
      options,
    );
  TestValidator.equals(
    "throwing source refused",
    throwing.success ? throwing.type : "refused",
    "refused",
  );
  TestValidator.predicate(
    "callback failure explained",
    throwing.diagnostics.includes("Source acquisition failed"),
  );
  const exhausted: IAutoMovieConicApproximation.IResult =
    AutoMovieRecoveryConicApproximation.approximateAhn(
      { ...cubic, breaks: [] },
      { ...options, maximumArcs: 1 },
    );
  TestValidator.equals(
    "unsplit inflection refused",
    exhausted.success ? exhausted.type : "refused",
    "refused",
  );
  TestValidator.predicate(
    "budget limitation explained",
    exhausted.diagnostics.some((diagnostic: string): boolean =>
      diagnostic.includes("budget exhausted"),
    ),
  );

  const mixed: IAutoMoviePlanarCurveSource = {
    domain: { start: 0, end: 2 },
    breaks: [1],
    closed: false,
    evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [
      Math.min(t, 1),
      0,
    ],
    derivative: (
      t: number,
      order: 1 | 2 | 3 | 4 | 5,
      side?: "left" | "right",
    ): Readonly<AutoMovieVector2Tuple> =>
      order === 1 && (t < 1 || (t === 1 && side === "left")) ? [1, 0] : [0, 0],
  };
  for (const approximate of [
    AutoMovieRecoveryConicApproximation.approximateAhn,
    AutoMovieRecoveryConicApproximation.approximateGhosh,
  ]) {
    const complete: IAutoMovieConicApproximation.IResult = approximate(
      RecoveryConicSources.line,
      options,
    );
    const partial: IAutoMovieConicApproximation.IResult = approximate(mixed, {
      ...options,
      maximumArcs: 2,
      maximumDepth: 1,
    });
    if (
      !complete.success ||
      complete.type !== "complete" ||
      !partial.success ||
      partial.type !== "partial"
    )
      throw new Error("Expected separate complete and partial conic fits");
    const retained: readonly [
      IAutoMovieRegisteredConicArc,
      ...IAutoMovieRegisteredConicArc[],
    ] = partial.arcs;
    TestValidator.predicate(
      "complete line retains the full domain",
      complete.arcs.length === 1 &&
        nclose(complete.arcs[0].domain[0], 0) &&
        nclose(complete.arcs[0].domain[1], 2),
    );
    TestValidator.predicate(
      "partial fit retains only the moving interval",
      retained.length === 1 &&
        nclose(retained[0].domain[0], 0) &&
        nclose(retained[0].domain[1], 1),
    );
  }
}
