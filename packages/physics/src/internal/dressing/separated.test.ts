import assert from "node:assert/strict";

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSoftBounds } from "@automovie/interface";
import { test } from "vitest";

import { garmentBranchMargins } from "./garmentBranchMargins";
import { separated } from "./separated";
import { upperMidpoint } from "./upperMidpoint";

function boxOnAxis(
  axis: "x" | "y" | "z",
  low: number,
  high: number,
): IAutoMovieSoftBounds {
  return {
    min: {
      x: axis === "x" ? low : 0,
      y: axis === "y" ? low : 0,
      z: axis === "z" ? low : 0,
    },
    max: {
      x: axis === "x" ? high : 1,
      y: axis === "y" ? high : 1,
      z: axis === "z" ? high : 1,
    },
  };
}

test("separated uses outward-rounded gap lower bounds on every axis", (): void => {
  const halfEps: number = Number.EPSILON / 2;
  const clearance: number = 1 + Number.EPSILON;
  const nearHigh: number = 1 + 2 * Number.EPSILON;
  const clearHigh: number = 1 + 3 * Number.EPSILON;
  // Plain binary64 subtraction rounds (1 + 2*eps) - eps/2 UP to 1 + 2*eps > clearance,
  // whereas outward-rounded lowerSum keeps the lower bound at 1 + eps <= clearance.
  assert.ok(nearHigh - halfEps > clearance);
  for (const axis of ["x", "y", "z"] as const) {
    const lowBox: IAutoMovieSoftBounds = boxOnAxis(axis, 0, halfEps);
    const boundaryBox: IAutoMovieSoftBounds = boxOnAxis(axis, nearHigh, nearHigh + 1);
    const clearBox: IAutoMovieSoftBounds = boxOnAxis(axis, clearHigh, clearHigh + 1);
    assert.equal(separated(boundaryBox, lowBox, clearance), false);
    assert.equal(separated(lowBox, boundaryBox, clearance), false);
    assert.equal(separated(clearBox, lowBox, clearance), true);
    assert.equal(separated(lowBox, clearBox, clearance), true);
  }
});

test("upperMidpoint and garmentBranchMargins round outward at half-ulp and subnormal boundaries", (): void => {
  const eps: number = Number.EPSILON;
  // Plain midpoint(1, 1 + eps) rounds down to 1, below exact 1 + eps/2.
  assert.equal(AutoMovieGeometryMath.midpoint(1, 1 + eps), 1);
  assert.equal(upperMidpoint(1, 1 + eps), 1 + eps);
  assert.equal(upperMidpoint(Number.MAX_VALUE, Number.MAX_VALUE), Number.MAX_VALUE);
  // Plain (5 * MIN_VALUE) / 2 rounds down to 2 * MIN_VALUE, below exact 2.5 * MIN_VALUE.
  const fiveSubnormal: number = 5 * Number.MIN_VALUE;
  assert.equal(fiveSubnormal / 2, 2 * Number.MIN_VALUE);
  assert.equal(upperMidpoint(0, fiveSubnormal), 3 * Number.MIN_VALUE);
  const margin = garmentBranchMargins(2 * Number.MIN_VALUE, {
    base: Number.MIN_VALUE,
    maximum: fiveSubnormal,
    faces: Float64Array.of(fiveSubnormal),
  });
  assert.equal(margin.maximum, 3 * Number.MIN_VALUE);
  assert.equal(margin.faces?.[0], 3 * Number.MIN_VALUE);
});
