import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createHumanOrderCues } from "./createHumanOrderCues";

test("cues each word of execution and its preparatory word before it, in time order", () => {
  assert.deepEqual(
    createHumanOrderCues([
      { word: "fire", time: 6, caution: 1 },
      { word: "aim", time: 3, caution: 2 },
      { word: "halt", time: 8 },
    ]),
    [
      { name: "aimCaution", time: 1 },
      { name: "aim", time: 3 },
      { name: "fireCaution", time: 5 },
      { name: "fire", time: 6 },
      { name: "halt", time: 8 },
    ],
  );
});

test("refuses a non-positive caution, one before the film and one at or before the previous word", () => {
  assert.throws(() => createHumanOrderCues([{ word: "go", time: 2, caution: 0 }]));
  assert.throws(() => createHumanOrderCues([{ word: "go", time: 1, caution: 2 }]));
  assert.throws(() =>
    createHumanOrderCues([
      { word: "ready", time: 1 },
      { word: "go", time: 2, caution: 1 },
    ]),
  );
  assert.equal(
    createHumanOrderCues([
      { word: "ready", time: 1 },
      { word: "go", time: 2, caution: 0.5 },
    ]).length,
    3,
  );
});
