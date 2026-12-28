import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector2Tuple,
  IAutoMoviePlanarCurveSource,
  IAutoMovieRegisteredConicArc,
} from "@automovie/interface";
import type { IAutoMovieConicApproximation } from "../contracts";

import { approximateRecoveryConicsGhosh } from "./approximateRecoveryConicsGhosh";

describe("approximateRecoveryConicsGhosh", (): void => {
  const options: IAutoMovieConicApproximation.IOptions = { toleranceMm: 0.0001, maximumArcs: 128, maximumDepth: 14 };

  test("builds bitangent conics over oriented sources", (): void => {
    for (const direction of [1, -1]) {
      const rx: number = direction === 1 ? 40 : 25;
      const ry: number = direction === 1 ? 20 : 25;
      const ellipse: IAutoMoviePlanarCurveSource = {
        domain: { start: 0, end: Math.PI / 2 },
        breaks: [],
        closed: false,
        evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [rx * Math.cos(t), direction * ry * Math.sin(t)],
        derivative: (t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => [
          rx * Math.cos(t + (order * Math.PI) / 2),
          direction * ry * Math.sin(t + (order * Math.PI) / 2),
        ],
      };
      const result: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh(ellipse, options);
      assert.ok(result.success && result.value.coverage === "complete", "ellipse complete");
      assert.equal(result.value.arcs.length, 1, "one bitangent conic");
      const arc: IAutoMovieRegisteredConicArc = result.value.arcs[0]!;
      assert.ok(nclose(arc.weight, Math.SQRT1_2, 1e-6), "quarter-conic weight");
      for (let i: number = 0; i <= 97; ++i) {
        // Independent Bernstein evaluation of the saved controls and weight.
        const u: number = i / 97;
        const w: readonly [number, number, number] = [(1 - u) ** 2, 2 * arc.weight * u * (1 - u), u * u];
        const sum: number = w[0] + w[1] + w[2];
        const x: number = (w[0] * arc.controls[0][0] + w[1] * arc.controls[1][0] + w[2] * arc.controls[2][0]) / sum;
        const y: number = (w[0] * arc.controls[0][1] + w[1] * arc.controls[1][1] + w[2] * arc.controls[2][1]) / sum;
        assert.ok(nclose((x / rx) ** 2 + (y / ry) ** 2, 1, 1e-6), "analytic implicit conic");
      }
    }
  });

  test("keeps every arc on one side of a supplied break", (): void => {
    const exponential: IAutoMoviePlanarCurveSource = {
      domain: { start: 0, end: 0.8 },
      breaks: [0.3],
      closed: false,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, Math.exp(t)],
      derivative: (t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => [order === 1 ? 1 : 0, Math.exp(t)],
    };
    const fit: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh(exponential, options);
    assert.ok(fit.success && fit.value.coverage === "complete", "broken graph complete");
    assert.ok(
      fit.value.arcs.every((arc: IAutoMovieRegisteredConicArc): boolean => !(arc.domain[0] < 0.3 && arc.domain[1] > 0.3)),
      "no arc spans the break",
    );
    let start = exponential.domain.start;
    for (const arc of fit.value.arcs) {
      assert.equal(arc.domain[0], start);
      assert.ok(arc.domain[1] > start);
      assert.ok(arc.maximumSampleErrorMm <= options.toleranceMm);
      start = arc.domain[1];
    }
    assert.equal(start, exponential.domain.end);
    assert.deepEqual(exponential.breaks, [0.3], "break list unchanged");
    const unbudgeted: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh(exponential, { ...options, maximumArcs: 0 });
    assert.ok(unbudgeted.success, "a budget without a meaning limits nothing here");
    assert.deepEqual(unbudgeted.value.arcs, fit.value.arcs);
    assert.ok(unbudgeted.warnings?.some(({ reason }): boolean => reason.startsWith("$options.maximumArcs is 0.")), "assumed budget named");
    const reversed: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh({ ...exponential, breaks: [0.8] }, options);
    assert.ok(!reversed.success, "a break outside the domain refused");
    assert.equal(reversed.value.coverage, "unavailable");
    assert.deepEqual(reversed.value.arcs, []);
    assert.equal(reversed.value.maximumSampleErrorMm, null);
    assert.ok(reversed.errors.length > 0, "invalid break explained");
  });

  test("qualifies a nearly parallel tangent pair only within the observed chord error", (): void => {
    // y = 4εt(1−t) has a true sagitta ε. Its endpoint directions
    // differ by less than the tangent intersection's resolution.
    const e: number = Number.EPSILON;
    const almost: IAutoMoviePlanarCurveSource = {
      domain: { start: 0, end: 1 }, breaks: [], closed: false,
      evaluate: (t: number): AutoMovieVector2Tuple => [t, 4 * e * t * (1 - t)],
      derivative: (t: number, order: 1 | 2 | 3 | 4 | 5): AutoMovieVector2Tuple =>
        order === 1 ? [1, 4 * e * (1 - 2 * t)] : order === 2 ? [0, -8 * e] : [0, 0],
    };
    const fit: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh(
      almost, { ...options, maximumArcs: 1, toleranceMm: 2 * e },
    );
    assert.ok(fit.success && fit.value.coverage === "complete");
    assert.ok(Math.abs(fit.value.maximumSampleErrorMm! / e - 1) < 4 * Number.EPSILON);
    const strict: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh(
      almost, { ...options, maximumArcs: 1, toleranceMm: e / 2 },
    );
    assert.ok(!strict.success || strict.value.coverage !== "complete");
  });

  test("measures rounding displacement even for analytically collinear samples", (): void => {
    const line: IAutoMoviePlanarCurveSource = {
      domain: { start: 0, end: 1 }, breaks: [], closed: false,
      evaluate: (t: number): AutoMovieVector2Tuple => [t, 1 + t / 10],
      derivative: (_t: number, order: 1 | 2 | 3 | 4 | 5): AutoMovieVector2Tuple =>
        order === 1 ? [1, 0.1] : [0, 0],
    };
    // The rounded midpoint and endpoints need not be exactly collinear.
    // Compare to a sample whose separation from the rounded chord is nonzero.
    const q: Readonly<AutoMovieVector2Tuple> = line.evaluate(1);
    const p: Readonly<AutoMovieVector2Tuple> = line.evaluate(0.25);
    const offset: number = Math.abs(p[1] - 1 - 0.25 * (q[1] - 1)) / Math.hypot(1, q[1] - 1);
    assert.ok(offset > 0);
    const fit: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh(line, options);
    assert.ok(fit.success && fit.value.maximumSampleErrorMm! >= offset);
  });

  test("retains the admitted prefix in a partial fit", (): void => {
    const limits: IAutoMovieConicApproximation.IOptions = { toleranceMm: 1e-5, maximumArcs: 128, maximumDepth: 20 };
    const line: IAutoMoviePlanarCurveSource = {
      domain: { start: 0, end: 2 },
      breaks: [],
      closed: false,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, 2 * t + 3],
      derivative: (_t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => (order === 1 ? [1, 2] : [0, 0]),
    };
    // A unit-speed segment on [0, 1] that halts at x = 1 for the rest of [0, 2].
    const halt: IAutoMoviePlanarCurveSource = {
      domain: { start: 0, end: 2 },
      breaks: [1],
      closed: false,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [Math.min(t, 1), 0],
      derivative: (t: number, order: 1 | 2 | 3 | 4 | 5, side?: "left" | "right"): Readonly<AutoMovieVector2Tuple> =>
        order === 1 && (t < 1 || (t === 1 && side === "left")) ? [1, 0] : [0, 0],
    };
    const complete: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh(line, limits);
    const partial: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh(halt, { ...limits, maximumArcs: 2, maximumDepth: 1 });
    assert.ok(complete.success && complete.value.coverage === "complete", "complete line");
    assert.ok(partial.success && partial.value.coverage === "partial", "partial halt");
    assert.equal(partial.value.maximumSampleErrorMm, partial.value.arcs[0]?.maximumSampleErrorMm);
    assert.ok(
      complete.value.arcs.length === 1 && nclose(complete.value.arcs[0]!.domain[0], 0, 1e-6) && nclose(complete.value.arcs[0]!.domain[1], 2, 1e-6),
      "complete line retains the full domain",
    );
    assert.ok(
      partial.value.arcs.length === 1 && nclose(partial.value.arcs[0]!.domain[0], 0, 1e-6) && nclose(partial.value.arcs[0]!.domain[1], 1, 1e-6),
      "partial fit retains only the moving interval",
    );
  });

  test("prunes rejected held-out sweeps and refines peaks cheaply on non-conic exponential arcs", (): void => {
    const exponential: IAutoMoviePlanarCurveSource = {
      domain: { start: 0, end: 1.5 },
      breaks: [],
      closed: false,
      evaluate: (t: number): Readonly<AutoMovieVector2Tuple> => [t, Math.exp(t)],
      derivative: (t: number, order: 1 | 2 | 3 | 4 | 5): Readonly<AutoMovieVector2Tuple> => [
        order === 1 ? 1 : 0,
        Math.exp(t),
      ],
    };
    const fit: IAutoMovieConicApproximation.IResult = approximateRecoveryConicsGhosh(exponential, options);
    assert.ok(fit.success && fit.value.coverage === "complete", "exponential complete");
    assert.ok(fit.value.arcs.length >= 2, "subdivided into multiple arcs");
    for (const arc of fit.value.arcs) {
      assert.ok(arc.maximumSampleErrorMm <= options.toleranceMm, `arc err=${arc.maximumSampleErrorMm}`);
    }
    // With Brent peak search and early held-out rejection on failing intervals, total
    // callback queries stay well below the old golden-section + 64-node full-sweep cost (> 2400).
    assert.ok(fit.value.queries < 1600, `expected < 1600 queries, got ${fit.value.queries}`);
  });
});
