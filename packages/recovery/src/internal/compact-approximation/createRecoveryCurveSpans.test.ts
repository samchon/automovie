import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { createRecoveryCurveSpans } from "./createRecoveryCurveSpans";
import type { IRecoveryCurveSpan } from "./IRecoveryCurveSpan";

describe("createRecoveryCurveSpans", (): void => {
  /** The curve [t, t^4] with its derivatives. */
  function quartic(t: number, order: number = 0): Readonly<AutoMovieVector2Tuple> {
    return [[t, 1, 0, 0, 0, 0][order]!, [1, 4, 12, 24, 24, 0][order]! * t ** Math.max(0, 4 - order)];
  }

  test("reads a polynomial source exactly at its declared degree", (): void => {
    const [span] = createRecoveryCurveSpans(quartic, [0, 1], 4).between(0, 1);
    // t^4 is the last Bernstein polynomial, and t has the controls 0, 1/4 to 1.
    span!.y.forEach((value: number, i: number): void => assert.ok(Math.abs(value - (i === 4 ? 1 : 0)) <= 1e-14));
    span!.x.forEach((value: number, i: number): void => assert.ok(Math.abs(value - i / 4) <= 1e-14));
    assert.equal(span!.residual, 0);
  });

  test("cuts the polynomials at the ends of the interval", (): void => {
    const spans: IRecoveryCurveSpan[] = createRecoveryCurveSpans(quartic, [0, 1, 2], 4).between(0.5, 1.5);
    assert.deepEqual(spans.map((span): number[] => [span.start, span.end]), [[0.5, 1], [1, 1.5]]);
    assert.ok(Math.abs(spans[0]!.y[0]! - 0.5 ** 4) <= 1e-15);
    assert.ok(Math.abs(spans[1]!.y.at(-1)! - 1.5 ** 4) <= 1e-14);
  });

  test("takes each side's own derivative at a bend", (): void => {
    const sides: string[] = [];
    const spans: IRecoveryCurveSpan[] = createRecoveryCurveSpans(
      (t, order, side) => {
        if (order === undefined) return [t, Math.abs(t)];
        if (t === 0) sides.push(side!);
        return order === 1 ? [1, t < 0 || side === "left" ? -1 : 1] : [0, 0];
      },
      [-1, 0, 1],
      3,
    ).between(-1, 1);
    assert.deepEqual(sides, ["left", "right"]);
    assert.ok(Math.abs(spans[0]!.y[2]! - 1 / 3) <= 1e-15 && Math.abs(spans[1]!.y[1]! - 1 / 3) <= 1e-15);
  });

  test("measures the interpolation error without a degree and lowers it by halving", (): void => {
    const spans = createRecoveryCurveSpans(
      (t, order) => [order === undefined ? t : order === 1 ? 1 : 0, Math.sin(t + ((order ?? 0) * Math.PI) / 2)],
      [0, 2],
      undefined,
    );
    // Two-point quintic interpolation of sin: |f^(6)| / 720 at the middle.
    const [whole] = spans.between(0, 2);
    assert.ok(whole!.residual > 0 && whole!.residual <= 1 / 720);
    assert.equal(spans.refine(1), true);
    const halves: IRecoveryCurveSpan[] = spans.between(0, 2);
    assert.equal(halves.length, 2);
    // The error falls with the sixth power of the width.
    for (const half of halves) assert.ok(half.residual <= whole!.residual / 32);
    const next: number = 1 + Number.EPSILON;
    assert.equal(createRecoveryCurveSpans(quartic, [1, next], undefined).refine(1), false);
  });
});
