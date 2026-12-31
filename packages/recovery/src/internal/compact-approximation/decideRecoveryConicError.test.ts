import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRegisteredPlanarCurvePieceConic } from "@automovie/interface";

import { decideRecoveryConicError } from "./decideRecoveryConicError";
import type { IRecoveryCurveSpan } from "./IRecoveryCurveSpan";

describe("decideRecoveryConicError", (): void => {
  const corner: number = Math.SQRT1_2;
  const quarter: IAutoMovieRegisteredPlanarCurvePieceConic = {
    kind: "conic",
    domain: [0, 1],
    controls: [[1, 0], [1, 1], [0, 1]],
    weight: corner,
    maximumSampleErrorMm: 0,
  };
  /** The usual cubic of a quarter circle leaves the circle by 2.7253e-4. */
  const handle: number = (4 / 3) * (Math.SQRT2 - 1);
  const cubic: IRecoveryCurveSpan = { start: 0, end: 1, x: [1, 1, handle, 0], y: [0, handle, 1, 1], residual: 0 };

  test("decides at the known distance of a cubic from its circle", (): void => {
    const near = decideRecoveryConicError(quarter, [cubic], 2.8e-4);
    assert.equal(near.accepted, true);
    assert.ok(near.bound >= 2.725e-4 && near.bound <= 2.8e-4);
    assert.equal(decideRecoveryConicError(quarter, [cubic], 2.6e-4).accepted, false);
  });

  test("rejects a source that runs back or leaves the triangle", (): void => {
    const back: IRecoveryCurveSpan[] = [
      { start: 0, end: 0.5, x: [1, 0.3], y: [0, 0.9], residual: 0 },
      { start: 0.5, end: 1, x: [0.3, 0], y: [0.9, 1], residual: 0 },
    ];
    assert.equal(decideRecoveryConicError(quarter, back, 10).accepted, true);
    back.splice(1, 0, { start: 0.5, end: 0.75, x: [0.3, 0.9], y: [0.9, 0.3], residual: 0 });
    back[2] = { start: 0.75, end: 1, x: [0.9, 0], y: [0.3, 1], residual: 0 };
    assert.equal(decideRecoveryConicError(quarter, back, 10).accepted, false);
    const outside: IRecoveryCurveSpan[] = [
      { start: 0, end: 0.5, x: [1, 2], y: [0, 2], residual: 0 },
      { start: 0.5, end: 1, x: [2, 0], y: [2, 1], residual: 0 },
    ];
    assert.equal(decideRecoveryConicError(quarter, outside, 10).accepted, false);
  });

  test("encloses identical parabolas immediately and preserves residual, ray-reversal rejection and quarter-circle bounds", (): void => {
    // Exact quadratic parabola matching weight=1 conic: accepted immediately at tight tolerance.
    const parabola: IAutoMovieRegisteredPlanarCurvePieceConic = {
      kind: "conic",
      domain: [0, 1],
      controls: [[0, 0], [0.5, 1], [1, 0]],
      weight: 1,
      maximumSampleErrorMm: 0,
    };
    const exactSpan: IRecoveryCurveSpan = {
      start: 0,
      end: 1,
      x: [0, 0.5, 1],
      y: [0, 1, 0],
      residual: 0,
    };
    const identical = decideRecoveryConicError(parabola, [exactSpan], 1e-12);
    assert.equal(identical.accepted, true);
    assert.ok(identical.bound <= 1e-12, `bound=${identical.bound}`);

    // Non-zero source residual is still respected (cannot accept when residual > tolerance).
    const noisy = decideRecoveryConicError(parabola, [{ ...exactSpan, residual: 0.05 }], 0.01);
    assert.equal(noisy.accepted, false);

    // Single-span S-curve that starts/ends inside the triangle but reverses rays inside
    // must NOT be falsely accepted by the Bernstein bound even at large tolerance.
    const reversingSingleSpan: IRecoveryCurveSpan = {
      start: 0,
      end: 1,
      x: [1, 0.1, 0.95, 0],
      y: [0, 0.95, 0.1, 1],
      residual: 0,
    };
    assert.equal(decideRecoveryConicError(quarter, [reversingSingleSpan], 0.05).accepted, false);

    // Undecided rounding counterexample: exact b0 = -2^-56 rounds to 0 in binary64.
    // Outward certificate must decline the Bernstein shortcut and fall back to chord subdivision.
    const outsideTiny: IRecoveryCurveSpan = {
      start: 0,
      end: 1,
      x: [0, 1, 1],
      y: [0, Math.pow(2, -55), 0],
      residual: 0,
    };
    assert.equal(decideRecoveryConicError(parabola, [outsideTiny], 0.4).accepted, false);

    // A 1-ULP shift past the apex has negative b0, so it must NOT take the 0-split
    // Bernstein shortcut (falls back to chord splits with bound >= 1e-4), whereas
    // the exact parabola takes the 0-split Bernstein bound (<= 1e-12).
    const undecidedShift: IRecoveryCurveSpan = {
      start: 0,
      end: 1,
      x: [0, 0.5 + Math.pow(2, -53), 1],
      y: [0, 1, 0],
      residual: 0,
    };
    const exactAtMilli = decideRecoveryConicError(parabola, [exactSpan], 1e-3);
    const shiftedAtMilli = decideRecoveryConicError(parabola, [undecidedShift], 1e-3);
    assert.ok(exactAtMilli.accepted && exactAtMilli.bound <= 1e-12, `exact bound=${exactAtMilli.bound}`);
    assert.ok(shiftedAtMilli.bound >= 1e-4, `undecided shift must fall back to chord splits, got bound=${shiftedAtMilli.bound}`);

    // Degenerate zero-area conic with coincident endpoints must decline shortcut and reject on split.
    const coincident: IAutoMovieRegisteredPlanarCurvePieceConic = {
      kind: "conic",
      domain: [0, 1],
      controls: [[0, 0], [0, 1], [0, 0]],
      weight: 1,
      maximumSampleErrorMm: 0,
    };
    assert.equal(
      decideRecoveryConicError(
        coincident,
        [{ start: 0, end: 1, x: [0, 0, 0], y: [0, 1, 0], residual: 0 }],
        0.05,
      ).accepted,
      false,
    );

    // Interior midpoint sample is still observed when Bernstein bound accepts without splitting.
    const shifted = decideRecoveryConicError(
      parabola,
      [{ start: 0, end: 1, x: [0, 0.5, 1], y: [0, 0.99, 0], residual: 0 }],
      0.01,
    );
    assert.equal(shifted.accepted, true);
    assert.ok(shifted.sample >= 0.0049 && shifted.sample <= 0.0051, `sample=${shifted.sample}`);
    assert.ok(shifted.bound >= shifted.sample && shifted.bound <= 0.01);

    // Non-finite weight must not trigger Bernstein acceptance.
    const nanConic: IAutoMovieRegisteredPlanarCurvePieceConic = {
      ...parabola,
      weight: NaN,
    };
    assert.equal(decideRecoveryConicError(nanConic, [exactSpan], 1e-3).accepted, false);
  });
});
