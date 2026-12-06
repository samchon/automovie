import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { shiver } from "./shiver";

test("trembles at 4 Hz, alternating sides, within the hunch's ramps", () => {
  const length: number = 2;
  const [hunch, tremor] = shiver({ length, amplitude: 1, random: AutoMovieEngineRandom.createRandom("shiver") });
  assert.deepEqual(hunch!.keys, [
    [0, 0],
    [0.15 * length, 1],
    [(1 - 0.15) * length, 1],
    [2, 0],
  ]);
  const keys = tremor!.keys;
  assert.deepEqual(keys[0], [0, 0]);
  assert.deepEqual(keys.at(-1), [length, 0]);
  const inner = keys.slice(1, -1);
  // An eighth-second half period leaves 15 turns before the end.
  assert.equal(inner.length, 15);
  inner.forEach(([time, value], i) => {
    assert.equal(time, (i + 0.5) / 8);
    assert.equal(Math.sign(value), i % 2 === 0 ? 1 : -1);
    assert.ok(Math.abs(value) <= 1);
  });
});
