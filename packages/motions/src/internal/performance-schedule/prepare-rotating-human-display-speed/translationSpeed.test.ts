import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { translationSpeed } from "./translationSpeed";

function linear(slopes: [number, number, number], times: number[] = [0, 2]): IAutoMovieMotionHumanPreparedCurve {
  return { times, width: 3, degree: 1, coefficients: [0, slopes[0], 1, slopes[1], 2, slopes[2]] };
}

test("bounds a linear translation's speed by its axis rates, rounded up", () => {
  const speed: number = translationSpeed(linear([1, -2, 2]), { start: 0.5, end: 1.5 })!;
  // The bound sums the axis rates' magnitudes.
  assert.ok(speed >= 5 && speed <= 5 * (1 + 1e-12), `speed ${speed}`);
});

test("reads a still translation as zero", () => {
  assert.equal(translationSpeed({ times: [0], width: 3, degree: 0, coefficients: [1, 2, 3] }, { start: 0, end: 1 }), 0);
});

test("certifies nothing for another width, degree or a window past the cell", () => {
  assert.equal(translationSpeed({ ...linear([1, 0, 0]), width: 4 }, { start: 0, end: 1 }), undefined);
  assert.equal(
    translationSpeed({ times: [0, 2], width: 3, degree: 3, coefficients: new Array(12).fill(0) }, { start: 0, end: 1 }),
    undefined,
  );
  assert.equal(translationSpeed(linear([1, 0, 0]), { start: 1, end: 3 }), undefined);
});
