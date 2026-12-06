import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { corner } from "./corner";

const boxes: IAutoMovieSubjectBox[] = [
  { min: { x: 0, y: -2, z: 1 }, max: { x: 1, y: 0, z: 4 } },
  { min: { x: -3, y: 1, z: 2 }, max: { x: 0.5, y: 5, z: 3 } },
];

test("takes the least minimum of every axis across the boxes", () => {
  assert.deepEqual(corner(boxes, "min"), { x: -3, y: -2, z: 1 });
});

test("takes the greatest maximum of every axis across the boxes", () => {
  assert.deepEqual(corner(boxes, "max"), { x: 1, y: 5, z: 4 });
});
