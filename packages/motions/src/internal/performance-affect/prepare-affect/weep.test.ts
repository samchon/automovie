import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { weep } from "./weep";

test("heaves every 2.5 s under a lowered head", () => {
  const [head, heave] = weep({ length: 6, amplitude: 1, random: AutoMovieEngineRandom.createRandom("weep") });
  assert.deepEqual(head!.keys, [
    [0, 0],
    [0.15 * 6, 1],
    [(1 - 0.2) * 6, 1],
    [6, 0],
  ]);
  // Two whole heaves fit in 6 s.
  assert.deepEqual(heave!.keys, [
    [0, 0],
    [1.25, 1],
    [2.5, 0],
    [3.75, 1],
    [5, 0],
  ]);
});
