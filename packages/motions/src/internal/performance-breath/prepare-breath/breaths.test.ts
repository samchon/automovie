import type { IAutoMovieRandom } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { breaths } from "./breaths";
import { prepareCycles } from "./prepareCycles";
import { prepareExertion } from "./prepareExertion";

/** A stream whose every draw is the same value. */
function constant(value: number): IAutoMovieRandom {
  const random: IAutoMovieRandom = {
    seed: "0000000000000000",
    block: (): [number, number, number, number] => [0, 0, 0, 0],
    uint32: (): number => 0,
    float: (): number => value,
    stream: (): IAutoMovieRandom => random,
  };
  return random;
}

test("keys every cycle the window touches at rest and at the top of its inhalation", () => {
  // Fifteen a minute from phase zero: a breath every 4 s, inhaling 42 % of it.
  const exertion = prepareExertion([]);
  const keys = breaths({ start: 0, end: 10 }, prepareCycles(15, 0, exertion), constant(0.99), exertion, 15);
  const expected: [number, number][] = [
    [0, 0],
    [0.42 * 4, 1],
    [4, 0],
    [4 + 0.42 * 4, 1],
    [8, 0],
    [8 + 0.42 * 4, 1],
    [12, 0],
  ];
  assert.equal(keys.length, expected.length);
  keys.forEach((key, i) => {
    assert.ok(Math.abs(key.time - expected[i]![0]) < 1e-6, `time ${key.time}`);
    assert.equal(key.volume, expected[i]![1]);
  });
});

test("sighs at two and a half tidal breaths when the cycle's draw falls under period over 300 s", () => {
  const exertion = prepareExertion([]);
  const cycles = prepareCycles(15, 0, exertion);
  const sighs = breaths({ start: 0, end: 3 }, cycles, constant(0), exertion, 15);
  assert.deepEqual(sighs.map(({ volume }) => volume), [0, 2.5, 0]);
  // A draw just above 4 s / 300 s keeps a tidal breath.
  const tidal = breaths({ start: 0, end: 3 }, cycles, constant(4 / 300), exertion, 15);
  assert.deepEqual(tidal.map(({ volume }) => volume), [0, 1, 0]);
});
