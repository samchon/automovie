import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryEventCurveSource,
} from "@automovie/interface";
import { AutoMovieRecoveryEventCurve } from "@automovie/recovery";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieRecoveryEventCurve.fullparentControls` admits the single complete
 * Bernstein curve that supplies an event occurrence, and gives its four
 * controls.
 *
 * Scenarios:
 *
 * 1. One millimetre cubic with one positive phase width gives its span.
 * 2. Two spans are refused.
 * 3. A zero phase width is refused.
 * 4. A two-span native path preserves its explicit chart partition and endpoint
 *    identity. A repeated knot, an endpoint phase outside the native chart and
 *    a zero-length line are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names one millimetre cubic and its positive phase-width requirement.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a native authority, admits a two-span partition, then supplies invalid widths, knots, phases and length.
 * @evidence contracts/development/testing.md#independent-expectations The fixture gives the exact native controls, normalized knot 0.75 and native endpoint identity arc.knot1. Phase 2 lies outside the normalized native chart.
 */
export function test_recovery_internal_read_event_curve_parent(): void {
  const net: AutoMovieCubicBezierControls3 = [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
  ];
  const curve: IAutoMovieCubicBezierCurve64 = {
    type: "cubicBezier",
    name: "arc",
    closed: false,
    unit: "mm",
    phaseUnit: "mm",
    phaseIntervals: [3],
    spans: [net],
  };
  function source(
    value: IAutoMovieCubicBezierCurve64,
  ): IAutoMovieRecoveryEventCurveSource {
    return {
      authority: "arc",
      curve: value,
      endpointAuthorities: ["start", "end"],
      start: 0,
      end: 1,
    };
  }
  TestValidator.equals(
    "the span",
    AutoMovieRecoveryEventCurve.fullparentControls(source(curve)),
    net,
  );
  TestValidator.error("two spans", (): unknown =>
    AutoMovieRecoveryEventCurve.fullparentControls(
      source({ ...curve, phaseIntervals: [1, 2], spans: [net, net] }),
    ),
  );
  TestValidator.error("a zero phase width", (): unknown =>
    AutoMovieRecoveryEventCurve.fullparentControls(
      source({ ...curve, phaseIntervals: [0] }),
    ),
  );

  const next: AutoMovieCubicBezierControls3 = [
    net[3],
    [4, 0, 0],
    [5, 0, 0],
    [6, 0, 0],
  ];
  const pair: IAutoMovieCubicBezierCurve64 = {
    ...curve,
    phaseIntervals: [3, 3],
    spans: [net, next],
  };
  const arc = AutoMovieRecoveryEventCurve.fromCurve({
    ...pair,
    canonicalKnots: [0, 0.75, 1],
  });
  TestValidator.equals(
    "explicit canonical knots and the original endpoint identity survive together",
    [
      AutoMovieRecoveryEventCurve.knots(arc),
      AutoMovieRecoveryEventCurve.endpointAuthority(arc.pieces[1]!, 0),
    ],
    [[0, 0.75, 1], "arc.knot1"],
  );
  TestValidator.error("a repeated canonical knot", (): unknown =>
    AutoMovieRecoveryEventCurve.fromCurve({
      ...pair,
      canonicalKnots: [0, 1, 1],
    }),
  );
  TestValidator.error(
    "an endpoint phase outside the native chart is not an interior endpoint",
    (): unknown =>
      AutoMovieRecoveryEventCurve.endpointAuthority(
        {
          ...arc.pieces[0]!,
          source: { ...arc.pieces[0]!.source, start: 2 },
        },
        0,
      ),
  );
  TestValidator.error("a line of zero length", (): unknown =>
    AutoMovieRecoveryEventCurve.line([1, 2, 3], [1, 2, 3], "point"),
  );
}
