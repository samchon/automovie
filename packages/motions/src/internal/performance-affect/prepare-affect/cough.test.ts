import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { cough } from "./cough";

const random = AutoMovieEngineRandom.createRandom("cough");

test("flexes three times half a second apart, each by the air it expels (Harris and Lawson 1968)", () => {
  const [pulse] = cough({ length: 1.7, amplitude: 1, random });
  assert.deepEqual(pulse!.keys, [
    [0.1, 0],
    [0.22, 1],
    [0.1 + 0.5, 0],
    [0.22 + 0.5, 28.5 / 53.2],
    [0.1 + 1, 0],
    [0.22 + 1, 18.8 / 53.2],
    [1.7, 0],
  ]);
});

test("drops the coughs a shorter display cannot reach", () => {
  const [pulse] = cough({ length: 1, amplitude: 1, random });
  assert.deepEqual(pulse!.keys, [
    [0.1, 0],
    [0.22, 1],
    [0.1 + 0.5, 0],
    [0.22 + 0.5, 28.5 / 53.2],
    [1, 0],
  ]);
});
