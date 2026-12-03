import type {
  AutoMovieVector2Tuple,
  IAutoMovieConicApproximation,
  IAutoMoviePlanarCurveSource,
  IAutoMovieRegisteredConicArc,
} from "@automovie/interface";
import { AutoMovieRecoveryConicApproximation as C } from "@automovie/recovery";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * `approximateRecoveryConicsGhosh` returns the endpoint-bitangent conic of a
 * smooth planar chart, never crossing a source break, and refuses to call a
 * chart complete when its arc budget is zero.
 *
 * Scenarios:
 *
 * 1. A quarter ellipse 40 by 20 and a reversed quarter circle of radius 25 each
 *    give one complete, uncertified arc of weight cos(pi / 4), whose points
 *    satisfy (x / rx)^2 + (y / ry)^2 = 1.
 * 2. The graph y = exp(t) over [0, 0.8], broken at 0.3, is complete and no arc
 *    spans the break, and the source's break list is not changed.
 * 3. A zero arc budget is not complete.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the tested smooth charts, explicit break and zero-arc refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Fits ellipse, reversed circle and split exponential charts, evaluates their coefficients and checks the source list after each fit.
 * @evidence contracts/development/testing.md#independent-expectations Quarter conics have weight cos(pi/4) and satisfy the known implicit ellipse. The exponential chart's authored break at 0.3 gives the no-crossing boundary.
 */
export function test_recovery_curves_approximate_conics_ghosh(): void {
  const options: IAutoMovieConicApproximation.IOptions = {
    toleranceMm: 0.0001,
    maximumArcs: 128,
    maximumDepth: 14,
  };
  for (const direction of [1, -1]) {
    const rx: number = direction === 1 ? 40 : 25;
    const ry: number = direction === 1 ? 20 : 25;
    const ellipse: IAutoMoviePlanarCurveSource = {
      domain: { start: 0, end: Math.PI / 2 },
      breaks: [],
      closed: false,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [
        rx * Math.cos(t),
        direction * ry * Math.sin(t),
      ],
      derivative: (
        t: number,
        order: 1 | 2 | 3 | 4 | 5,
      ): Readonly<AutoMovieVector2Tuple> => [
        rx * Math.cos(t + (order * Math.PI) / 2),
        direction * ry * Math.sin(t + (order * Math.PI) / 2),
      ],
    };
    const result: IAutoMovieConicApproximation.IResult = C.approximateGhosh(
      ellipse,
      options,
    );
    TestValidator.equals(
      "ellipse complete",
      result.success ? result.type : "refused",
      "complete",
    );
    TestValidator.equals("one bitangent conic", result.arcs.length, 1);
    TestValidator.equals("sampled, not certified", result.certified, false);
    const arc: IAutoMovieRegisteredConicArc = result.arcs[0]!;
    TestValidator.predicate(
      "quarter-conic weight",
      nclose(arc.weight, Math.SQRT1_2, 1e-6),
    );
    for (let i: number = 0; i <= 97; ++i) {
      const p: Readonly<AutoMovieVector2Tuple> = C.evaluate(arc, i / 97);
      TestValidator.predicate(
        "analytic implicit conic",
        nclose((p[0] / rx) ** 2 + (p[1] / ry) ** 2, 1, 1e-6),
      );
    }
  }

  const exponential: IAutoMoviePlanarCurveSource = {
    domain: { start: 0, end: 0.8 },
    breaks: [0.3],
    closed: false,
    evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, Math.exp(t)],
    derivative: (
      t: number,
      order: 1 | 2 | 3 | 4 | 5,
    ): Readonly<AutoMovieVector2Tuple> => [order === 1 ? 1 : 0, Math.exp(t)],
  };
  const fit: IAutoMovieConicApproximation.IResult = C.approximateGhosh(
    exponential,
    options,
  );
  TestValidator.equals(
    "broken graph complete",
    fit.success ? fit.type : "refused",
    "complete",
  );
  TestValidator.predicate(
    "no arc spans the break",
    fit.arcs.every(
      (arc: IAutoMovieRegisteredConicArc): boolean =>
        !(arc.domain[0] < 0.3 && arc.domain[1] > 0.3),
    ),
  );
  TestValidator.equals("break list unchanged", exponential.breaks, [0.3]);

  const unbudgeted: IAutoMovieConicApproximation.IResult = C.approximateGhosh(
    exponential,
    { ...options, maximumArcs: 0 },
  );
  TestValidator.predicate(
    "a zero arc budget is not complete",
    !unbudgeted.success || unbudgeted.type !== "complete",
  );
}
