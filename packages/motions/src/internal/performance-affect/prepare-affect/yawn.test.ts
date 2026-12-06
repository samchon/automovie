import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { yawn } from "./yawn";

test("opens the jaw and tips the head back to a peak at two fifths of its length", () => {
  const pulses = yawn({ length: 6, amplitude: 1, random: AutoMovieEngineRandom.createRandom("yawn") });
  assert.equal(pulses.length, 1);
  assert.deepEqual(pulses[0]!.keys, [
    [0, 0],
    [0.4 * 6, 1],
    [6, 0],
  ]);
  assert.deepEqual(pulses[0]!.angles, [
    ["jaw", [25, 0, 0]],
    ["head", [-15, 0, 0]],
    ["chest", [-5, 0, 0]],
  ]);
});
