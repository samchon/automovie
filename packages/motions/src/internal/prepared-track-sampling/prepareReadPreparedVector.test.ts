import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";

test("reads each axis of the segment holding the time, the later one at a shared key", () => {
  // [0, 1]: (u, 0, 1); [1, 2]: (1, u, 1 + u), u from each segment's start.
  const read = prepareReadPreparedVector({
    times: [0, 1, 2],
    width: 3,
    degree: 1,
    coefficients: [0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 1],
  });
  assert.deepEqual(read(0.5), { x: 0.5, y: 0, z: 1 });
  assert.deepEqual(read(1), { x: 1, y: 0, z: 1 });
  assert.deepEqual(read(1.5), { x: 1, y: 0.5, z: 1.5 });
  // Beyond the last key it holds the last value.
  assert.deepEqual(read(5), { x: 1, y: 1, z: 2 });
});
