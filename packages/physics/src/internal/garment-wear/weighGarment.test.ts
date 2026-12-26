import type { IAutoMovieRigLooseSheet } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { weighGarment } from "./weighGarment";

/** A square of a stated side in two triangles, one of whose edges is the side. */
function square(side: number, more: Partial<IAutoMovieRigLooseSheet> = {}): IAutoMovieRigLooseSheet & { readonly flat: Float64Array } {
  return {
    type: "sheet", id: "cloth", fixed: [], material: "cloth", thickness: 0.001, bend: 0,
    rest: Float64Array.of(0, 0, 0, side, 0, 0, 0, side, 0, side, side, 0),
    triangles: Uint32Array.of(0, 1, 2, 1, 3, 2),
    flat: Float64Array.of(0, 0, side, 0, 0, side, side, 0, side, side, 0, side),
    density: 0.2, stretch: 100, across: 50, shear: 5,
    ...more,
  };
}

test("the factor brings the way of one step down to the tolerance", (): void => {
  const [extension, step, near] = [0.5, 0.001, 0.0002];
  const times: number = weighGarment(square(0.1), extension, step, 10, near);
  // The greatest tension is half of 100 N/m. A strip of one edge pulls its mass by T dt² / (m h).
  assert.ok(Math.abs((0.5 * 100 * step * step) / (0.2 * times * 0.1) - near) < 1e-15, String(times));
  // Of several cloths the one counts through which a pull goes fastest, not the one that is the hardest to stretch.
  const other: IAutoMovieRigLooseSheet.IPanel = { from: 0, count: 1, density: 0.8, stretch: 200 };
  assert.equal(weighGarment(square(0.1, { panels: [other] }), extension, step, 10, near), times);
  assert.ok(Math.abs(weighGarment(square(0.1, { panels: [{ ...other, density: 0.1 }] }), extension, step, 10, near) / times - 4) < 1e-12);
});

test("a pull still goes there and back in the time that the cloth has", (): void => {
  const seconds: number = 0.25;
  const times: number = weighGarment(square(1), 0.5, 0.01, seconds, 1e-6);
  const speed: number = Math.sqrt(100 / (0.2 * times));
  assert.ok(Math.abs(speed * seconds - 2 * Math.SQRT2) < 1e-12, String(times));
});

test("a cloth that is known well enough, or whose greatest tension nobody states, keeps its mass", (): void => {
  assert.equal(weighGarment(square(0.1), 0.5, 0.001, 10, 1), 1);
  assert.equal(weighGarment(square(0.1), 0, 0.001, 10, 0.0002), 1);
  assert.equal(weighGarment(square(0.1, { stretch: null, across: null, shear: null }), 0.5, 0.001, 10, 0.0002), 1);
});
