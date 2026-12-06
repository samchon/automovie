import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sigh } from "./sigh";

test("inhales over two fifths, lets the shoulders fall below rest and drops the head", () => {
  const [shoulders, chest, head] = sigh({ length: 10, amplitude: 1, random: AutoMovieEngineRandom.createRandom("sigh") });
  assert.deepEqual(shoulders!.keys, [
    [0, 0],
    [0.4 * 10, 1],
    [0.85 * 10, -1 / 3],
    [10, 0],
  ]);
  assert.deepEqual(chest!.keys, [
    [0, 0],
    [0.4 * 10, 1],
    [10, 0],
  ]);
  assert.deepEqual(head!.keys, [
    [0.4 * 10, 0],
    [0.85 * 10, 1],
    [10, 0],
  ]);
});
