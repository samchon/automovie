import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sob } from "./sob";

function inspirations(amplitude: number): number {
  const [, train] = sob({ length: 8, amplitude, random: AutoMovieEngineRandom.createRandom("sob") });
  return train!.keys.filter(([, value]) => value === 1).length;
}

test("holds a flexed trunk over the whole display", () => {
  const [flexion] = sob({ length: 4, amplitude: 1, random: AutoMovieEngineRandom.createRandom("sob") });
  assert.deepEqual(flexion!.keys, [
    [0, 0],
    [0.08 * 4, 1],
    [(1 - 0.2) * 4, 1],
    [4, 0],
  ]);
});

test("closes its inspirations together as the amplitude grows, within half to double", () => {
  assert.ok(inspirations(2) > inspirations(1));
  assert.ok(inspirations(1) > inspirations(0.5));
  // The density is clamped to the band.
  assert.equal(inspirations(4), inspirations(2));
  assert.equal(inspirations(0.1), inspirations(0.5));
});
