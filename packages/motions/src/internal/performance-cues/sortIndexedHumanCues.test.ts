import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sortIndexedHumanCues } from "./sortIndexedHumanCues";

test("orders cues by time, then by their declared order at a shared time", () => {
  assert.deepEqual(
    sortIndexedHumanCues([
      { cue: { name: "c", time: 2 }, order: 0 },
      { cue: { name: "b", time: 1 }, order: 2 },
      { cue: { name: "a", time: 1 }, order: 1 },
    ]),
    [
      { name: "a", time: 1 },
      { name: "b", time: 1 },
      { name: "c", time: 2 },
    ],
  );
});
