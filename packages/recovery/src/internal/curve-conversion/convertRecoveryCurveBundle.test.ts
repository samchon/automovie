import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCubicBezierCurve64,
  IAutoMoviePolylineFit,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryCurveData,
  IAutoMovieRecoveryCurveBundle,
} from "../contracts";

import { convertRecoveryCurveBundle } from "./convertRecoveryCurveBundle";

describe("convertRecoveryCurveBundle", (): void => {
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

  test("converts a fit's curve and keeps its other fields", (): void => {
    const fit: IAutoMoviePolylineFit = {
      curve,
      sampleMaximumMm: 0.5,
      polylineUpperEstimateMm: 0.6,
      toleranceMet: true,
      observationsPerSpan: 4,
      handleFallbacks: 0,
    };
    const converted: AutoMovieRecoveryCurveData<IAutoMoviePolylineFit, "hermite"> =
      convertRecoveryCurveBundle(fit, "hermite");
    assert.equal(converted.curve.type, "cubicHermite");
    assert.equal(converted.sampleMaximumMm, 0.5);
    assert.equal(converted.observationsPerSpan, 4);
    assert.equal(fit.curve.type, "cubicBezier");
  });

  test("converts every declared curve place without modifying the source record", (): void => {
    const record: IAutoMovieRecoveryCurveBundle = {
      loft: { sections: [{ loops: [{ curve: { ...curve, name: "lofted" } }] }] },
      sections: [{ loops: [{ curve: { ...curve, name: "loop" } }] }],
      reports: [{ open: [{ curve: { ...curve, name: "arc" } }] }],
      curveOverrides: [{ curve: { ...curve, name: "override" } }],
    };
    const before: string = JSON.stringify(record);
    const both: IAutoMovieRecoveryCurveBundle = convertRecoveryCurveBundle(record, "hermite");
    assert.deepEqual(
      [
        both.loft!.sections[0]!.loops[0]!.curve.type,
        both.sections![0]!.loops[0]!.curve.type,
        both.reports![0]!.open[0]!.curve.type,
        both.curveOverrides![0]!.curve.type,
      ],
      ["cubicHermite", "cubicHermite", "cubicHermite", "cubicHermite"],
    );
    assert.equal(JSON.stringify(record), before);
  });

  test("leaves absent curve places absent", (): void => {
    const converted: IAutoMovieRecoveryCurveBundle = convertRecoveryCurveBundle({}, "bezier");
    assert.deepEqual(converted, {});
  });
});
