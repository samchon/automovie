import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryEventCurvePiece,
  IAutoMovieRecoveryEventCurveSource,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryEventCurve } from "../index";

describe("AutoMovieRecoveryEventCurve", (): void => {
  describe("native event curves", (): void => {
    test("restricts native cubic controls to forward and reversed occurrences", (): void => {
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
      function piece(
        start: number,
        end: number,
      ): IAutoMovieRecoveryEventCurvePiece {
        return {
          source: {
            authority: "arc",
            curve,
            endpointAuthorities: ["start", "end"],
            start,
            end,
          },
          width: 1,
        };
      }
      function xs(controls: AutoMovieCubicBezierControls3): number[] {
        return controls.map((point: readonly number[]): number => point[0]!);
      }
      function close(actual: number[], expected: number[]): boolean {
        return actual.every((value: number, at: number): boolean =>
          nclose(value, expected[at]!, 1e-12),
        );
      }
      assert.equal(
        close(xs(AutoMovieRecoveryEventCurve.controls(piece(0, 1))), [0, 1, 2, 3]),
        true,
        "the whole curve",
      );
      assert.equal(
        close(
          xs(AutoMovieRecoveryEventCurve.controls(piece(0.5, 1))),
          [1.5, 2, 2.5, 3],
        ),
        true,
        "the upper half",
      );
      assert.equal(
        close(
          xs(AutoMovieRecoveryEventCurve.controls(piece(1, 0.5))),
          [3, 2.5, 2, 1.5],
        ),
        true,
        "the upper half reversed",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryEventCurve.controls(piece(0.5, 0.5)),
        "an empty interval",
      );
    });

    test("retains canonical knots and rejects invalid parent charts", (): void => {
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
      assert.deepStrictEqual(
        AutoMovieRecoveryEventCurve.fullparentControls(source(curve)),
        net,
        "the span",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryEventCurve.fullparentControls(
            source({ ...curve, phaseIntervals: [1, 2], spans: [net, net] }),
          ),
        "two spans",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryEventCurve.fullparentControls(
            source({ ...curve, phaseIntervals: [0] }),
          ),
        "a zero phase width",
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
      assert.deepStrictEqual(
        [
          AutoMovieRecoveryEventCurve.knots(arc),
          AutoMovieRecoveryEventCurve.endpointAuthority(arc.pieces[1]!, 0),
        ],
        [[0, 0.75, 1], "arc.knot1"],
        "explicit canonical knots and the original endpoint identity survive together",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryEventCurve.fromCurve({
            ...pair,
            canonicalKnots: [0, 1, 1],
          }),
        "a repeated canonical knot",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryEventCurve.endpointAuthority(
            {
              ...arc.pieces[0]!,
              source: { ...arc.pieces[0]!.source, start: 2 },
            },
            0,
          ),
        "an endpoint phase outside the native chart is not an interior endpoint",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryEventCurve.line([1, 2, 3], [1, 2, 3], "point"),
        "a line of zero length",
      );
    });
  });
});
