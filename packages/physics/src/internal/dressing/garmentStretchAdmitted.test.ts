import type { IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { garmentStretchAdmitted } from "./garmentStretchAdmitted";

/** A right triangle of cloth with legs of 1 m, drawn between the origin and these two corners. */
function admitted(stretch: number, first: readonly [number, number], second: readonly [number, number]): boolean {
  const topology = {
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }], indices: [0, 1, 2],
  } as unknown as IAutoMovieGarmentTopology;
  return garmentStretchAdmitted(topology, Float32Array.of(0, 0, 0, ...first, 0, ...second, 0), stretch);
}

test("a cloth is admitted up to its stretch and refused one step of its coordinates past it", (): void => {
  // 2^-23 is the step of a binary32 number between 1 and 2.
  const step: number = 1 / 8_388_608;
  assert.ok(admitted(0.5, [1.5 - step, 0], [0, 1.5 - step]));
  assert.ok(admitted(0.5, [1.5, 0], [0, 1.5]));
  assert.ok(!admitted(0.5, [1.5 + step, 0], [0, 1.5]));
  assert.ok(!admitted(0.5, [1.5, 0], [0, 1.5 + step]));
});

test("a shear within the length of both threads still stretches the cloth between them", (): void => {
  // The squared stretch along the worst direction is 1.162 and 1.221, and 1.1 allows 1.21.
  assert.ok(admitted(0.1, [1, 0], [0.15, 1]));
  assert.ok(!admitted(0.1, [1, 0], [0.2, 1]));
});

test("a triangle drawn as a line is refused", (): void => {
  assert.ok(!admitted(0.5, [1, 0], [1, 0]));
  assert.ok(!admitted(0.5, [0, 0], [0, 1]));
});

test("physical binary64 stretch rejects 1 + 2^-26 at zero stretch and survives 2^24 translation", (): void => {
  const topology = {
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    indices: [0, 1, 2],
  } as unknown as IAutoMovieGarmentTopology;
  const eps26: number = 1 / 67_108_864;
  const physicalOver = Float64Array.of(0, 0, 0, 1 + eps26, 0, 0, 0, 1, 0);
  assert.equal(garmentStretchAdmitted(topology, physicalOver, 0), false);
  assert.equal(garmentStretchAdmitted(topology, Float32Array.from(physicalOver), 0), true);

  const shift24: number = 16_777_216;
  const physicalShifted = Float64Array.of(
    shift24, shift24, 0,
    shift24 + 1, shift24, 0,
    shift24, shift24 + 1, 0,
  );
  assert.equal(garmentStretchAdmitted(topology, physicalShifted, 0), true);
  assert.equal(garmentStretchAdmitted(topology, Float32Array.from(physicalShifted), 0), false);
});
