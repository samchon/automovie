import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createHumanLayerInstants } from "./createHumanLayerInstants";

test("names the onset, full, offset and end of a window faded in and out", () => {
  assert.deepEqual(createHumanLayerInstants(1, 5, 0.5), [
    { name: "onset", time: 1 },
    { name: "full", time: 1.5 },
    { name: "offset", time: 4.5 },
    { name: "end", time: 5 },
  ]);
});

test("fades over the segment clock's 0.2 s by default, at most half the window", () => {
  assert.deepEqual(
    createHumanLayerInstants(0, 2, undefined).map(({ time }) => time),
    [0, 0.2, 2 - 0.2, 2],
  );
  assert.deepEqual(
    createHumanLayerInstants(0, 1, 3).map(({ time }) => time),
    [0, 0.5, 0.5, 1],
  );
  // A negative fade does not fade.
  assert.deepEqual(
    createHumanLayerInstants(0, 1, -1).map(({ time }) => time),
    [0, 0, 1, 1],
  );
});
