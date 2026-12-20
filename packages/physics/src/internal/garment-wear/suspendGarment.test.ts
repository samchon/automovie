import assert from "node:assert/strict";
import { it } from "vitest";

import { suspendGarment } from "./suspendGarment";

it("supports only the uppermost paired seams at shared placement levels", () => {
  const positions = Float64Array.from([1, 1, 3, 2, 3, 1, 2, 4, 4, 2]
    .flatMap((height) => [0, height, 0]));
  const levels = suspendGarment({ seams: [
    { id: "lower", a: [0], b: [1], notches: [null] },
    { id: "left", a: [2, 3], b: [4, 5], notches: [null, null] },
    { id: "right", a: [6, 7], b: [8, 9], notches: [null, null] },
  ] }, positions);
  assert.deepEqual(levels.map(({ particle, height }) => [particle, height]), [
    [2, 3], [4, 3], [3, 1.5], [5, 1.5], [6, 3], [8, 3], [7, 3], [9, 3],
  ]);
});
