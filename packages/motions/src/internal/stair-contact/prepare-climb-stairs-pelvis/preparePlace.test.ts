import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { preparePlace } from "./preparePlace";

function along(ratio: number): IAutoMovieVector3 {
  return { x: 0, y: ratio, z: 2 * ratio };
}

test("places by the eased share of the interval", () => {
  const place: (t: number) => IAutoMovieVector3 = preparePlace(1, 3, along, (u: number): number => u * u);
  assert.deepEqual(place(1), { x: 0, y: 0, z: 0 });
  assert.deepEqual(place(2), { x: 0, y: 0.25, z: 0.5 });
  assert.deepEqual(place(3), { x: 0, y: 1, z: 2 });
});

test("holds the ends outside the interval", () => {
  const place: (t: number) => IAutoMovieVector3 = preparePlace(1, 3, along, (u: number): number => u);
  assert.deepEqual(place(0), { x: 0, y: 0, z: 0 });
  assert.deepEqual(place(5), { x: 0, y: 1, z: 2 });
});
