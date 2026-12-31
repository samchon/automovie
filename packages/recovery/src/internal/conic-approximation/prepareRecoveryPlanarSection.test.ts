import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieCompactCurveApproximation,
  IAutoMovieCubicBezierCurve64,
  IAutoMoviePiecewisePlanarCurveSource,
} from "@automovie/interface";
import type {
  IAutoMovieConicApproximation,
  IAutoMovieRecoverySections,
  IAutoMovieRecoverySectionsInput,
} from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRecoveryCompactApproximation } from "../../curves/AutoMovieRecoveryCompactApproximation";
import { AutoMovieRecoveryConicApproximation } from "../../curves/AutoMovieRecoveryConicApproximation";
import { AutoMovieRecoveryCurveConversion } from "../../curves/AutoMovieRecoveryCurveConversion";
import { AutoMovieRecoveryObservation } from "../../observation/AutoMovieRecoveryObservation";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("AutoMovieRecoveryConicApproximation.fromSection", (): void => {
  const frame: IAutoMovieRecoverySections.IFrame = {
    originMm: [100, -40, 50], u: [0, 1, 0], v: [0, 0, 1], n: [1, 0, 0],
  };
  const controls: AutoMovieVector3Tuple[] = [
    [105, -40, 50], [105, -39, 54], [105, -38, 54], [105, -37, 50],
  ];
  const profile: IAutoMovieCubicBezierCurve64 = {
    name: "arch", type: "cubicBezier", unit: "mm", phaseUnit: "mm", closed: false,
    phaseIntervals: [2, 4],
    spans: [
      [controls[0]!, controls[1]!, controls[2]!, controls[3]!],
      [[105, -37, 50], [105, -37, 46], [105, -37, 42], [105, -37, 38]],
    ],
  };
  const options: IAutoMovieConicApproximation.IOptions = {
    toleranceMm: 1e-8, maximumArcs: 32, maximumDepth: 8,
  };

  // The largest coordinate in the chart is 12 mm. Allow for three
  // differences, projections and de Casteljau interpolation at this scale.
  function check(actual: Readonly<AutoMovieVector2Tuple>, x: number, y: number): void {
    assert.ok(Math.hypot(actual[0] - x, actual[1] - y) <= 64 * Number.EPSILON * 12);
  }

  test("compacts smooth section seams while preserving required landmarks in both bases", (): void => {
    // The two halves of x = 3t, y = 3t². Both coordinates increase through the seam.
    const section: IAutoMovieCubicBezierCurve64 = {
      ...profile, phaseIntervals: [1, 1],
      spans: [
        [[105, -40, 50], [105, -39, 50], [105, -38, 51], [105, -37, 53]],
        [[105, -37, 53], [105, -36, 55], [105, -35, 58], [105, -34, 62]],
      ],
    };
    const budget: IAutoMovieCompactCurveApproximation.IOptions = {
      degree: 3, toleranceMm: 1e-8, maximumPieces: 1, maximumDepth: 1, maximumQueries: 64,
    };
    for (const curve of [section, AutoMovieRecoveryCurveConversion.convertCurve(section, "hermite")]) {
      const split: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
        AutoMovieRecoveryConicApproximation.fromSection(curve, frame, 5, 0),
      );
      assert.equal(AutoMovieRecoveryCompactApproximation.approximate(split, budget).status, "refused");
      const source: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
        AutoMovieRecoveryCompactApproximation.fromSection(curve, frame, 5, 0, 45, []),
      );
      assert.deepEqual(source.knots, [1]);
      assert.deepEqual(source.breaks, []);
      const fitted: IAutoMovieCompactCurveApproximation.IResult =
        AutoMovieRecoveryCompactApproximation.approximate(source, budget);
      assert.equal(fitted.status, "complete");
      assert.equal(fitted.pieces.length, 1);
      assert.ok(fitted.errorBoundMm !== null && fitted.errorBoundMm <= budget.toleranceMm);
      for (const t of [0, 0.125, 1, 1.75, 2])
        check(AutoMovieRecoveryCompactApproximation.evaluate(fitted.pieces[0]!, t / 2), 3 * t, 3 * t * t);
      const required: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
        AutoMovieRecoveryCompactApproximation.fromSection(curve, frame, 5, 0, 45, [1]),
      );
      assert.deepEqual(required.breaks, [1]);
      assert.equal(AutoMovieRecoveryCompactApproximation.approximate(required, budget).status, "refused");
    }
  });

  test("retains a support on a smooth seam and a turn on an increasing run", (): void => {
    const section: IAutoMovieCubicBezierCurve64 = {
      ...profile, phaseIntervals: [1, 1, 1],
      spans: [
        [[105, 0, 0], [105, 1, 2], [105, 2, 3], [105, 3, 3]],
        [[105, 3, 3], [105, 4, 3], [105, 5, 2], [105, 6, 0]],
        [[105, 6, 0], [105, 16, -1], [105, 26, -2], [105, 36, -3]],
      ],
    };
    for (const [degrees, breaks] of [[45, [1, 2]], [90, [1]]] as const) {
      const source: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
        AutoMovieRecoveryCompactApproximation.fromSection(section, frame, 5, 0, degrees, []),
      );
      assert.deepEqual(source.breaks, breaks);
      assert.deepEqual(source.knots, [1, 2]);
    }
    const bad = AutoMovieRecoveryCompactApproximation.fromSection(section, frame, 5, 0, 180, [0, 1, 1.5, 3]);
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors.map((finding): string => finding.path), [
      "$input.cornerDegrees", "$input.requiredSeams[0]", "$input.requiredSeams[2]", "$input.requiredSeams[3]",
    ]);
  });

  test("retains native phase, one-sided jets and an interior support through projection", (): void => {
    const source: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
      AutoMovieRecoveryConicApproximation.fromSection(profile, frame, 5, 0),
    );
    // On the first span x = 1.5t, y = 6t − 3t². The second
    // travels 12 mm downwards in four phase units at fixed x.
    for (const t of [1, 0.3, 1.9, 0, 1.125]) {
      check(source.evaluate(t), 1.5 * t, 6 * t - 3 * t * t);
      check(source.derivative(t, 1), 1.5, 6 - 6 * t);
      check(source.derivative(t, 2), 0, -6);
      for (const order of [3, 4, 5] as const) check(source.derivative(t, order), 0, 0);
    }
    check(source.derivative(2, 1, "left"), 1.5, -6);
    check(source.derivative(2, 1, "right"), 0, -3);
    check(source.derivative(2, 2), 0, 0);
    check(source.evaluate(6), 3, -12);
    assert.throws((): void => { source.evaluate(6.01); }, RangeError);
    assert.throws((): void => { source.derivative(-0.01, 5); }, RangeError);
    const fit: IAutoMovieConicApproximation.IValue = requireRecoveryValue(
      AutoMovieRecoveryConicApproximation.approximateAhn(source, options),
    );
    assert.equal(fit.coverage, "complete");
    assert.ok(fit.arcs.some((arc): boolean => arc.domain[1] === 1));
    for (const arc of fit.arcs)
      for (let j: number = 0; j <= 31; j++) {
        const [x, y] = AutoMovieRecoveryConicApproximation.evaluate(arc, j / 31);
        const error: number = arc.domain[1] <= 2 ? y - 4 * x + 4 * x * x / 3 : x - 3;
        assert.ok(Math.abs(error) < options.toleranceMm);
      }
  });

  test("reads the directions of a frame that was saved with six digits", (): void => {
    // The plane stands upright. The ends are 2u + 3v and 5u - v.
    const n: AutoMovieVector3Tuple = [0.119615, 0.99282, 0];
    const u: AutoMovieVector3Tuple = [-0.99282, 0.119615, 0];
    const length: number = Math.hypot(...n);
    const exact: AutoMovieVector3Tuple = [-n[1] / length, n[0] / length, 0];
    const at = (x: number, y: number): AutoMovieVector3Tuple => [x * exact[0], x * exact[1], y];
    const source: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
      AutoMovieRecoveryConicApproximation.fromSection({
        ...profile, phaseIntervals: [1],
        spans: [[at(2, 3), at(3, 1), at(4, 0), at(5, -1)]],
      }, { originMm: [0, 0, 0], n, u, v: [0, 0, 1] }, 0, 64 * Number.EPSILON),
    );
    check(source.evaluate(0), 2, 3);
    check(source.evaluate(1), 5, -1);
  });

  test("separates the two bends of a cubic and detaches from the caller's storage", (): void => {
    // x = 3q, y = (2q − 1)³ + 3q, q = t/2.
    const start: AutoMovieVector3Tuple = [105, -40, 49];
    const source: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
      AutoMovieRecoveryConicApproximation.fromSection({
        ...profile, phaseIntervals: [2],
        spans: [[start, [105, -39, 52], [105, -38, 51], [105, -37, 54]]],
      }, frame, 5, 0),
    );
    start[2] = 0;
    check(source.evaluate(0), 0, -1);
    check(source.evaluate(1), 1.5, 1.5);
    check(source.derivative(0.25, 3), 0, 6);
    assert.ok(source.breaks.some((t: number): boolean => Math.abs(t - 1) < 16 * Number.EPSILON));
    assert.ok(source.derivative(0.5, 2)[1] < 0 && source.derivative(1.5, 2)[1] > 0);
  });

  test("preserves a concave notch from closed measured polylines in either basis", (): void => {
    // A 6 × 4 rectangle with a 2 × 2 cut-out has signed area 20.
    // Replacing it with its supports alone would fill the missing four.
    const corners: AutoMovieVector2Tuple[] = [
      [0, 0], [6, 0], [6, 4], [4, 4], [4, 2], [2, 2], [2, 4], [0, 4],
    ];
    for (const curveFormat of ["bezier", "hermite"] as const) {
      const observed = AutoMovieRecoveryObservation.observePolyline({
        name: "notch", closed: true, corners: corners.map((_, i: number): number => i),
        pointsMm: corners.map(([u, v]): AutoMovieVector3Tuple => [105, u - 40, v + 50]),
        toleranceMm: 1e-8, maxSpans: 8, parameterization: "chord",
      }, { curveFormat });
      assert.ok(observed.success && observed.value !== null);
      const source: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
        AutoMovieRecoveryConicApproximation.fromSection(observed.value.curve, frame, 5, 0),
      );
      assert.ok(source.closed);
      const fit: IAutoMovieConicApproximation.IValue = requireRecoveryValue(
        AutoMovieRecoveryConicApproximation.approximateAhn(source, options),
      );
      assert.equal(fit.coverage, "complete");
      let twiceArea: number = 0;
      for (const arc of fit.arcs) {
        const [a, , b] = arc.controls;
        twiceArea += a[0] * b[1] - a[1] * b[0];
      }
      assert.ok(Math.abs(twiceArea / 2 - 20) < 64 * Number.EPSILON * 24);
      check(source.evaluate(source.domain.end), ...source.evaluate(0));
    }
  });

  test("retains roundoff-scale curvature events as observations on a rounded straight cut", (): void => {
    // A degree-elevated diagonal with both handles rounded outwards.
    // Its velocity is uniform to roundoff. The curvature numerator still
    // changes sign at the midpoint, which remains available for probing.
    const delta: number = 4 * Number.EPSILON;
    const source: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
      AutoMovieRecoveryConicApproximation.fromSection({
        ...profile, phaseIntervals: [1],
        spans: [[[0, 0, 0], [0, 1, 1 + delta], [0, 2, 2 - delta], [0, 3, 3]]],
      }, { ...frame, originMm: [0, 0, 0] }, 0, 0),
    );
    assert.deepEqual(source.breaks, []);
    assert.ok(source.knots.some((t: number): boolean => Math.abs(t - 0.5) < 32 * Number.EPSILON));
    assert.ok(source.derivative(0, 2)[1] < 0 && source.derivative(1, 2)[1] > 0);
    const fit: IAutoMovieConicApproximation.IValue = requireRecoveryValue(
      AutoMovieRecoveryConicApproximation.approximateGhosh(source, { ...options, maximumArcs: 1 }),
    );
    assert.equal(fit.coverage, "complete");
    assert.ok(fit.maximumSampleErrorMm! <= options.toleranceMm);
  });

  test("recovers the measured triangular support at two stations of a tetrahedron", (): void => {
    const input: IAutoMovieRecoverySectionsInput = {
      name: "simplex", coordinatesMm: [2, 1], axis: [0, 2, 0], reference: [1, 0, 0],
      verticesMm: [[0, 0, 0], [3, 0, 0], [0, 0, 3], [0, 3, 0]],
      triangles: [[0, 3, 1], [0, 2, 3], [0, 1, 2], [1, 3, 2]],
      toleranceMm: 0.01, maxSpans: 12, exactCoordinateAliases: false,
      sourceOrientationSign: 1, cornerDegrees: 45,
    };
    const observed = AutoMovieRecoveryObservation.observeSections(input, { curveFormat: "bezier" });
    assert.ok(observed.success && observed.value !== null);
    for (const section of observed.value.sections) {
      const source: IAutoMoviePiecewisePlanarCurveSource = requireRecoveryValue(
        AutoMovieRecoveryConicApproximation.fromSection(
          section.loops[0]!.curve, observed.value.frame, section.coordinateMm, 16 * Number.EPSILON,
        ),
      );
      const result: IAutoMovieConicApproximation.IResult =
        AutoMovieRecoveryConicApproximation.approximateGhosh(source, options);
      const fit: IAutoMovieConicApproximation.IValue = requireRecoveryValue(result);
      if (fit.coverage !== "complete")
        assert.fail(JSON.stringify({
          station: section.coordinateMm,
          contour: section.loops[0]!.curve,
          breaks: source.breaks,
          covered: fit.arcs.map((arc) => arc.domain),
          findings: (result.success ? result.warnings : result.errors)?.map(({ reason }) => reason),
        }));
      // x + z ≤ 3 − y. In the registered frame U = z and V = x.
      const side: number = 3 - section.coordinateMm;
      const ends: Readonly<AutoMovieVector2Tuple>[] = fit.arcs.map((arc) => arc.controls[0]);
      assert.ok(Math.abs(Math.max(...ends.map((p): number => p[0])) - side) < 32 * Number.EPSILON);
      assert.ok(Math.abs(Math.max(...ends.map((p): number => p[1])) - side) < 32 * Number.EPSILON);
    }
  });

  test("reports a Hermite handle overflow before projecting the section", (): void => {
    const result = AutoMovieRecoveryConicApproximation.fromSection(
      {
        ...profile, type: "cubicHermite", phaseIntervals: [6],
        spans: [{
          start: controls[0]!, end: controls[3]!,
          startDerivative: [0, Number.MAX_VALUE, 0], endDerivative: [0, 0, 1],
        }],
      },
      frame, 5, 0,
    );
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.path, "$input.curve.spans[0]");
    assert.match(result.errors[0]!.reason, /handle/u);
  });

  test("rejects escaping handles, an open seam and an unrepresentable phase derivative", (): void => {
    const escaped: IAutoMovieCubicBezierCurve64 = {
      ...profile, spans: [[controls[0]!, [105.125, -39, 54], controls[2]!, controls[3]!], profile.spans[1]!],
    };
    assert.ok(AutoMovieRecoveryConicApproximation.fromSection(escaped, frame, 5, 0.125).success);
    const outside = AutoMovieRecoveryConicApproximation.fromSection(escaped, frame, 5, 0.124);
    assert.ok(!outside.success);
    assert.equal(outside.errors[0]!.path, "$input.curve.spans[0][1]");
    const open = AutoMovieRecoveryConicApproximation.fromSection({ ...profile, closed: true }, frame, 5, 0);
    assert.ok(!open.success);
    assert.match(open.errors[0]!.reason, /disconnected/u);
    const tiny = AutoMovieRecoveryConicApproximation.fromSection(
      { ...profile, phaseIntervals: [Number.MIN_VALUE, 4] }, frame, 5, 0,
    );
    assert.ok(!tiny.success);
    assert.match(tiny.errors[0]!.reason, /derivative/u);
    const bad = AutoMovieRecoveryConicApproximation.fromSection(
      { ...profile, phaseIntervals: [0, 4] }, { ...frame, n: [-1, 0, 0] }, 5, -1,
    );
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors.map((finding): string => finding.path), [
      "$input.planeToleranceMm", "$input.frame", "$input.curve.phaseIntervals[0]",
    ]);
  });
});
