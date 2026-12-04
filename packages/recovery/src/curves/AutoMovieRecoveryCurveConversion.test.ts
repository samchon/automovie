import type {
  AutoMovieRecoveryCurveData,
  IAutoMovieCubicBezierCurve64,
  IAutoMoviePolylineFit,
  IAutoMovieRecoveryCurveBundle,
  IAutoMovieRecoveryHermiteCurve,
  IAutoMovieRecoveryHermiteSpan,
  IAutoMovieVector3,
} from "@automovie/interface";

import { vclose } from "../../../../test/src/features/internal/vclose";
import {
  assert,
  describe,
  test,
} from "../../../../test/src/support/unit";
import { AutoMovieRecoveryCurveConversion } from "../index";

describe("AutoMovieRecoveryCurveConversion", (): void => {
  test(
    "convertCurve round-trips cubic controls and derivatives over the original phase width",
    (): void => {
      const bezier: IAutoMovieCubicBezierCurve64 = {
        type: "cubicBezier",
        name: "polynomial",
        closed: false,
        unit: "mm",
        phaseUnit: "mm",
        phaseIntervals: [2],
        spans: [
          [
            [0, 0, 0],
            [0, 0, 4 / 3],
            [4 / 3, 0, 8 / 3],
            [4, 8, 4],
          ],
        ],
      };
      function v(p: readonly number[]): IAutoMovieVector3 {
        return {
          x: p[0]!,
          y: p[1]!,
          z: p[2]!,
        };
      }
      const hermite: IAutoMovieRecoveryHermiteCurve =
        AutoMovieRecoveryCurveConversion.convertCurve(bezier, "hermite");
      const span: IAutoMovieRecoveryHermiteSpan = hermite.spans[0]!;
      assert.ok(
        hermite.type === "cubicHermite" &&
          hermite.name === "polynomial" &&
          vclose(v(span.start), v([0, 0, 0]), 1e-12) &&
          vclose(v(span.end), v([4, 8, 4]), 1e-12) &&
          vclose(v(span.startDerivative), v([0, 0, 2]), 1e-12) &&
          vclose(v(span.endDerivative), v([4, 12, 2]), 1e-12),
        "the polynomial's ends and derivatives",
      );
      const back: IAutoMovieCubicBezierCurve64 =
        AutoMovieRecoveryCurveConversion.convertCurve(hermite, "bezier");
      assert.ok(
        back.spans[0]!.every((control: readonly number[], k: number): boolean =>
          vclose(v(control), v(bezier.spans[0]![k]!), 1e-12),
        ),
        "the original controls",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCurveConversion.convertCurve(
            { ...bezier, phaseIntervals: [0] },
            "hermite",
          ),
        /original positive phase widths are required/,
        "a zero phase width",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCurveConversion.convertCurve(
            { ...bezier, phaseIntervals: [] },
            "hermite",
          ),
        /original positive phase widths are required/,
        "a missing phase width",
      );
    },
  );

  test(
    "convertBundle converts saved curves without modifying the source record",
    (): void => {
      const curve: IAutoMovieCubicBezierCurve64 = {
        type: "cubicBezier",
        name: "line",
        closed: false,
        unit: "mm",
        phaseUnit: "mm",
        phaseIntervals: [3],
        spans: [
          [
            [0, 0, 0],
            [1, 0, 0],
            [2, 0, 0],
            [3, 0, 0],
          ],
        ],
      };
      const fit: IAutoMoviePolylineFit = {
        curve,
        sampleMaximumMm: 0.5,
        polylineUpperEstimateMm: 0.6,
        toleranceMet: true,
        observationsPerSpan: 4,
        handleFallbacks: 0,
      };
      const converted: AutoMovieRecoveryCurveData<
        IAutoMoviePolylineFit,
        "hermite"
      > = AutoMovieRecoveryCurveConversion.convertBundle(fit, "hermite");
      assert.ok(
        converted.curve.type === "cubicHermite" &&
          converted.sampleMaximumMm === 0.5 &&
          converted.observationsPerSpan === 4,
        "the fit's curve",
      );
      const record: IAutoMovieRecoveryCurveBundle = {
        sections: [{ loops: [{ curve: { ...curve, name: "loop" } }] }],
        reports: [{ open: [{ curve: { ...curve, name: "arc" } }] }],
      };
      const both: AutoMovieRecoveryCurveData<
        IAutoMovieRecoveryCurveBundle,
        "hermite"
      > = AutoMovieRecoveryCurveConversion.convertBundle(record, "hermite");
      assert.deepStrictEqual(
        [
          both.sections![0]!.loops[0]!.curve.type,
          both.reports![0]!.open[0]!.curve.type,
        ],
        ["cubicHermite", "cubicHermite"],
        "the loop and the arc",
      );
      assert.deepStrictEqual(
        [fit.curve.type, record.sections![0]!.loops[0]!.curve.type],
        ["cubicBezier", "cubicBezier"],
        "the input kept",
      );
    },
  );
});

test("rebinds an unbound publication through the public entry without touching either record", (): void => {
  const source = Object.freeze({});
  const result = Object.freeze({});
  assert.equal(AutoMovieRecoveryCurveConversion.rebindRecoveryCurveAuthorities(source, result), undefined);
  assert.deepEqual(source, {});
  assert.deepEqual(result, {});
});
