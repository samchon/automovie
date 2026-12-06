import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { laugh } from "./laugh";

test("trains notes 210 ms apart (Provine 1996) under a head held back", () => {
  const length: number = 1.5;
  const [head, notes] = laugh({ length, amplitude: 1, random: AutoMovieEngineRandom.createRandom("laugh") });
  assert.deepEqual(head!.keys, [
    [0, 0],
    [0.1 * length, 1],
    [0.67 * length, 1],
    [length, 0],
  ]);
  // Seven whole notes fit in 1.5 s: a rest at each note's start, a peak 35 %
  // in, and a closing rest at 7 x 0.21 s.
  const keys = notes!.keys;
  assert.equal(keys.length, 2 * 7 + 1);
  for (let note: number = 0; note < 7; ++note) {
    assert.deepEqual(keys[2 * note], [note * 0.21, 0]);
    const peak: number = (note + 0.35) * 0.21;
    assert.equal(keys[2 * note + 1]![0], peak);
    // Faded in over the first tenth and out over the last third.
    assert.equal(keys[2 * note + 1]![1], Math.min(1, peak / (0.1 * length), (length - peak) / (0.33 * length)));
  }
  assert.deepEqual(keys.at(-1), [7 * 0.21, 0]);
});
