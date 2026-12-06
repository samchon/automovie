import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { gasp } from "./gasp";

test("peaks a quarter second in and exhales to the end", () => {
  const random = AutoMovieEngineRandom.createRandom("gasp");
  for (const length of [1, 1.5, 3])
    assert.deepEqual(gasp({ length, amplitude: 1, random })[0]!.keys, [
      [0, 0],
      [0.25, 1],
      [length, 0],
    ]);
});
