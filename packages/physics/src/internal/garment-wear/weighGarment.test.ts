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
  const { falls, times } = weighGarment(square(0.1), extension, step, 10, near, 0);
  // The greatest tension is half of 100 N/m. A strip of one edge pulls its mass by T dt² / (m h).
  assert.ok(Math.abs((0.5 * 100 * step * step) / (0.2 * times * 0.1) - near) < 1e-15, String(times));
  assert.equal(falls, 0);
  // Of several cloths the one counts through which a pull goes fastest, not the one that is the hardest to stretch.
  const other: IAutoMovieRigLooseSheet.IPanel = { from: 0, count: 1, density: 0.8, stretch: 200 };
  assert.equal(weighGarment(square(0.1, { panels: [other] }), extension, step, 10, near, 0).times, times);
  assert.ok(Math.abs(weighGarment(square(0.1, { panels: [{ ...other, density: 0.1 }] }), extension, step, 10, near, 0).times / times - 4) < 1e-12);
});

test("a pull still goes there and back in the time that the cloth has", (): void => {
  const seconds: number = 0.25;
  const { times } = weighGarment(square(1), 0.5, 0.01, seconds, 1e-6, 0);
  const speed: number = Math.sqrt(100 / (0.2 * times));
  assert.ok(Math.abs(speed * seconds - 2 * Math.SQRT2) < 1e-12, String(times));
});

test("a cloth under a weight falls by its own size and then finds its rest, both cut short alike", (): void => {
  // A diagonal of 0.2 m falls by its length in 0.2 s at 10 m/s². The factor asked for is 6.25, so a pull goes 0.4 m at
  // the root of 500 / 6.25 m/s.
  const cloth = square(0.2 * Math.SQRT1_2);
  const near: number = (500 * 0.5 * 1e-6) / (6.25 * 0.2 * Math.SQRT1_2);
  const [fall, pass]: readonly [number, number] = [0.2, 0.4 / Math.sqrt(80)];
  const enough = weighGarment(cloth, 0.5, 0.001, 1, near, 10);
  assert.ok(Math.abs(enough.falls - fall) < 1e-12 && Math.abs(enough.times - 6.25) < 1e-12, JSON.stringify(enough));
  const half = weighGarment(cloth, 0.5, 0.001, (fall + pass) / 2, near, 10);
  // Half of the time for the pull asks for twice its speed, and so for a quarter of the mass.
  assert.ok(Math.abs(half.falls - fall / 2) < 1e-12 && Math.abs(half.times - 6.25 / 4) < 1e-12, JSON.stringify(half));
});

test("a cloth that is known well enough, or whose greatest tension nobody states, keeps its mass", (): void => {
  const own = { falls: 0, times: 1 };
  assert.deepEqual(weighGarment(square(0.1), 0.5, 0.001, 10, 1, 10), own);
  assert.deepEqual(weighGarment(square(0.1), 0, 0.001, 10, 0.0002, 10), own);
  assert.deepEqual(weighGarment(square(0.1, { stretch: null, across: null, shear: null }), 0.5, 0.001, 10, 0.0002, 10), own);
});
