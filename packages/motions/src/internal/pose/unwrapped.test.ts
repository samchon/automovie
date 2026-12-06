import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { unwrapped } from "./unwrapped";

test("takes the short turn across both seams without changing linear coordinates", () => {
  const input: readonly (readonly number[])[] = [
    [10, 175, -175],
    [370, -175, 175],
    [-720, 535, -535],
  ];
  const output: number[][] = unwrapped(input, [1, 2]);
  assert.deepEqual(output, [
    [10, 175, -175],
    [370, 185, -185],
    [-720, 175, -175],
  ]);
  assert.deepEqual(input[1], [370, -175, 175]);
  assert.notEqual(output[0], input[0]);
});
