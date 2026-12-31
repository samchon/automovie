import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryBernsteinSubdivision64 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
} from "@automovie/interface";

import { requireRecoveryValue } from "../test/requireRecoveryValue";

import { fitRecoveryBezierPolyline } from "./fitRecoveryBezierPolyline";

describe("fitRecoveryBezierPolyline", (): void => {
  function path(
    pointsMm: AutoMovieVector3Tuple[],
    patch: Partial<IAutoMoviePolylineFitInput> = {},
  ): IAutoMoviePolylineFitInput {
    return {
      name: "path",
      pointsMm,
      closed: false,
      corners: [],
      toleranceMm: 0.1,
      maxSpans: 1,
      parameterization: "chord",
      ...patch,
    };
  }

  /** Every span the observer is told about, as [span, first, last]. */
  function observed(
    input: IAutoMoviePolylineFitInput,
  ): { fit: IAutoMoviePolylineFit; spans: [number, number, number][] } {
    const spans: [number, number, number][] = [];
    const fit: IAutoMoviePolylineFit = requireRecoveryValue(fitRecoveryBezierPolyline(
      input,
      (span: number, first: number, last: number): void => {
        spans.push([span, first, last]);
      },
    ));
    return { fit, spans };
  }

  function quarterCircle(samples: number): AutoMovieVector3Tuple[] {
    return Array.from({ length: samples }, (_, i: number): AutoMovieVector3Tuple => {
      const angle: number = (Math.PI / 2) * (i / (samples - 1));
      return [10 * Math.cos(angle), 10 * Math.sin(angle), 0];
    });
  }

  test("fits a straight three-millimetre path in one span with thirds as handles", (): void => {
    const fit: IAutoMoviePolylineFit = requireRecoveryValue(fitRecoveryBezierPolyline(
      path([
        [0, 0, 0],
        [3, 0, 0],
      ]),
    ));
    // Two points leave the handle equations singular, so each handle is a third of the chord.
    assert.deepEqual(fit.curve.spans, [
      [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [3, 0, 0],
      ],
    ]);
    assert.deepEqual(fit.curve.phaseIntervals, [3]);
    assert.equal(fit.handleFallbacks, 1);
    assert.equal(fit.toleranceMet, true);
    assert.equal(fit.observationsPerSpan, 2);
  });

  test("fits with an assumed tolerance or without a span limit where the given one has no meaning", (): void => {
    for (const [patch, name] of [[{ toleranceMm: 0 }, "$input.toleranceMm"], [{ maxSpans: 0 }, "$input.maxSpans"]] as const) {
      const result = fitRecoveryBezierPolyline(path([[0, 0, 0], [3, 0, 0]], patch));
      assert.ok(!result.success && result.value !== null);
      assert.equal(result.value.toleranceMet, true);
      assert.equal(result.value.curve.spans.length, 1);
      assert.deepEqual(result.errors.map((finding) => finding.path), [name]);
    }
  });

  test("refuses invalid observations before reporting correspondence", (): void => {
    const line: AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [3, 0, 0],
    ];
    const refusals: readonly [IAutoMoviePolylineFitInput, RegExp][] = [
      [path(line, { corners: [2] }), /Corner index does not address an observation/u],
      [path(line, { corners: [-1] }), /Corner index does not address an observation/u],
      [path([[0, 0, 0]]), /ordered physical observations/u],
      [path(line, { closed: true }), /ordered physical observations/u],
      [path([[0, 0, 0], [0, 0, 0]]), /Adjacent observations collapse/u],
    ];
    for (const [input, diagnostic] of refusals) {
      let observations: number = 0;
      const result = fitRecoveryBezierPolyline(input, (): void => {
        observations++;
      });
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.match(result.errors[0]!.reason, diagnostic);
      assert.equal(observations, 0);
    }
  });

  test("splits at a declared corner and keeps each straight leg straight", (): void => {
    const { fit, spans } = observed(
      path(
        [
          [0, 0, 0],
          [1, 0, 0],
          [2, 0, 0],
          [2, 1, 0],
          [2, 2, 0],
        ],
        { corners: [2], maxSpans: 2 },
      ),
    );
    assert.deepEqual(spans, [
      [0, 0, 2],
      [1, 2, 4],
    ]);
    assert.deepEqual(fit.curve.phaseIntervals, [2, 2]);
    for (const span of fit.curve.spans)
      for (const control of span) assert.equal(control[2], 0);
    assert.ok(fit.curve.spans[0]!.every((control) => control[1] === 0));
    assert.ok(fit.curve.spans[1]!.every((control) => control[0] === 2));
    assert.equal(fit.toleranceMet, true);
  });

  test("splits a closed path at half its length when no corner is declared", (): void => {
    const square: AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
    ];
    const { fit, spans } = observed(path(square, { closed: true, maxSpans: 8 }));
    assert.equal(fit.curve.closed, true);
    assert.equal(spans[0]![1], 0);
    assert.equal(spans.at(-1)![2], 4);
    // The first knot after the start lies at half the 4 mm perimeter.
    assert.ok(spans.some(([, first]) => first === 2));
    const length: number = fit.curve.phaseIntervals.reduce((sum, width) => sum + width, 0);
    assert.ok(Math.abs(length - 4) <= 1e-12);
  });

  test("subdivides a curved path within the span budget and covers every observation", (): void => {
    const points: AutoMovieVector3Tuple[] = quarterCircle(9);
    const { fit, spans } = observed(path(points, { toleranceMm: 0.001, maxSpans: 8 }));
    assert.ok(spans.length > 1 && spans.length <= 8);
    assert.equal(spans[0]![1], 0);
    assert.equal(spans.at(-1)![2], points.length - 1);
    for (let i: number = 1; i < spans.length; i++) assert.equal(spans[i]![1], spans[i - 1]![2]);
    assert.deepEqual(
      spans.map(([span]) => span),
      spans.map((_, index: number) => index),
    );
    assert.equal(fit.curve.spans.length, spans.length);
  });

  test("fits an unevenly observed quarter circle in one span", (): void => {
    // The best cubic of a quarter circle strays about 0.02 % of the radius, so 0.0028 mm holds
    // for a radius of 10 mm. Points that crowd at one end must not cost a second span.
    for (const power of [1, 1.7, 3]) {
      const points: AutoMovieVector3Tuple[] = Array.from({ length: 513 }, (_, i: number): AutoMovieVector3Tuple => {
        const angle: number = (Math.PI / 2) * (i / 512) ** power;
        return [10 * Math.cos(angle), 10 * Math.sin(angle), 0];
      });
      const parameters: number[][] = [];
      const fit: IAutoMoviePolylineFit = requireRecoveryValue(fitRecoveryBezierPolyline(
        path(points, { toleranceMm: 0.0028 }),
        (_span: number, _first: number, _last: number, u: readonly number[]): void => {
          parameters.push([...u]);
        },
      ));
      assert.equal(fit.curve.spans.length, 1);
      assert.ok(fit.toleranceMet);
      assert.ok(parameters[0]!.every((u: number, i: number): boolean => i === 0 || u > parameters[0]![i - 1]!));
    }
  });

  test("encloses the observed residual at every shared chord endpoint", (): void => {
    const wave: AutoMovieVector3Tuple[] = Array.from(
      { length: 25 },
      (_, i: number): AutoMovieVector3Tuple => {
        const x: number = (2000 * i) / 24;
        return [x, 0, 2 * Math.sin((Math.PI * x) / 1000)];
      },
    );
    const fit: IAutoMoviePolylineFit = requireRecoveryValue(fitRecoveryBezierPolyline(
      path(wave, { toleranceMm: 0.07, maxSpans: wave.length - 1 }),
    ));
    assert.ok(fit.toleranceMet);
    assert.ok(fit.polylineUpperEstimateMm >= fit.sampleMaximumMm);
  });

  test("bounds each part of the curve by its own cut and chord, evenly observed or not", (): void => {
    for (const power of [1, 2]) {
      const points: AutoMovieVector3Tuple[] = Array.from({ length: 33 }, (_, i: number): AutoMovieVector3Tuple => {
        const angle: number = (Math.PI / 2) * (i / 32) ** power;
        return [10 * Math.cos(angle), 10 * Math.sin(angle), 0];
      });
      const parameters: number[][] = [];
      const fit: IAutoMoviePolylineFit = requireRecoveryValue(fitRecoveryBezierPolyline(
        path(points, { toleranceMm: 1 }),
        (_span: number, _first: number, _last: number, u: readonly number[]): void => {
          parameters.push([...u]);
        },
      ));
      assert.equal(fit.curve.spans.length, 1);
      const u: number[] = parameters[0]!;
      const controls: AutoMovieVector3Tuple[] = fit.curve.spans[0]!.map(
        (control): AutoMovieVector3Tuple => [control[0], control[1], control[2]],
      );
      let expected: number = 0;
      for (let i: number = 1; i < points.length; ++i) {
        // The part is cut from the whole curve alone, so no error of an earlier cut reaches it.
        const part = AutoMovieGeometryBernsteinSubdivision64.restrict(controls, u[i - 1]!, u[i]!);
        part.forEach((control: AutoMovieVector3Tuple, k: number): void => {
          const chord: number[] = control.map(
            (_, axis: number): number => points[i - 1]![axis]! + ((points[i]![axis]! - points[i - 1]![axis]!) * k) / 3,
          );
          expected = Math.max(expected, Math.hypot(...control.map((x: number, axis: number): number => x - chord[axis]!)));
        });
      }
      assert.ok(expected > 1e-3);
      assert.ok(
        Math.abs(fit.polylineUpperEstimateMm - expected) <= 1e-11,
        `${power}: ${fit.polylineUpperEstimateMm} and ${expected}`,
      );
    }
  });

  test("divides the spans of a zigzag that no cubic fits", (): void => {
    // Teeth of 2 mm never fit within 0.5 mm, so the path is divided down to single chords. A
    // fit that polishes each hopeless span to the last bit runs past the time limit here.
    const points: AutoMovieVector3Tuple[] = Array.from({ length: 65 }, (_, i: number): AutoMovieVector3Tuple => [
      3 * i, i % 2 === 0 ? 0 : 2 + 0.3 * Math.sin(i), 0,
    ]);
    const { fit, spans } = observed(path(points, { toleranceMm: 0.5, maxSpans: 64 }));
    assert.equal(spans.length, points.length - 1);
    // A span of one chord keeps the tangents of the path and may stray from the chord.
    assert.equal(fit.toleranceMet, false);
    assert.equal(spans[0]![1], 0);
    assert.equal(spans.at(-1)![2], points.length - 1);
    for (let i: number = 1; i < spans.length; i++) assert.equal(spans[i]![1], spans[i - 1]![2]);
  });

  test("reports undecided when a curved path needs more spans than the budget", (): void => {
    const result = fitRecoveryBezierPolyline(path(quarterCircle(9), { toleranceMm: 0.001, maxSpans: 1 }));
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.kind, "undecided");
    if (result.errors[0]?.kind === "undecided") {
      assert.equal(result.errors[0].value.termination, "exhausted");
      assert.equal(result.errors[0].value.limit, 1);
      assert.equal(result.errors[0].value.unit, "spans");
    }
    assert.match(result.errors[0]!.reason, /Fitted span budget exhausted/u);
  });

  test("preserves only the fitted prefix when a later corner span spends the budget", (): void => {
    const points: AutoMovieVector3Tuple[] = [[5, 0, 0], ...quarterCircle(9)];
    const result = fitRecoveryBezierPolyline(path(points, { corners: [1], toleranceMm: 0.001, maxSpans: 2 }));
    assert.ok(!result.success && result.value !== null);
    assert.equal(result.errors[0]?.kind, "undecided");
    assert.equal(result.errors[0]?.path, "$input.maxSpans");
    assert.equal(result.value.curve.closed, false);
    assert.equal(result.value.toleranceMet, false);
    assert.equal(result.value.curve.spans.length, 1);
    assert.deepEqual(result.value.curve.spans[0]?.[3], points[1]);
  });

  test("parameterizes by centripetal distance when asked", (): void => {
    const points: AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [1, 0, 0],
      [5, 0, 0],
    ];
    const parameters: number[][] = [];
    requireRecoveryValue(fitRecoveryBezierPolyline(
      path(points, { parameterization: "centripetal", toleranceMm: 10 }),
      (_span: number, _first: number, _last: number, u: readonly number[]): void => {
        parameters.push([...u]);
      },
    ));
    // Square roots of the 1 mm and 4 mm chords: 1 / (1 + 2); the loose tolerance admits the first fit.
    assert.ok(Math.abs(parameters[0]![1]! - 1 / 3) <= 1e-12);
    assert.equal(parameters[0]![0], 0);
    assert.equal(parameters[0]![2], 1);
  });
});
