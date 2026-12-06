import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IWalkPace } from "../IWalkPace";
import { prepareTimedProgress } from "./prepareTimedProgress";

// A pace covering 3 m at 1 m/s from 0.2 m in at its start, ending at 3 s.
const PACE: IWalkPace = {
  steps: 4,
  period: 0.75,
  swing: 0.3,
  last: 3,
  first: 0.1,
  front: 0.5,
  stride: 0.75,
  progress: (t: number): number => 0.2 + t,
};

function travel(film: number): number {
  return film / 4;
}

test("reads the pace's progress at the walk's own time behind its lag", () => {
  const at: (t: number, film?: number) => number = prepareTimedProgress(PACE, 3, 0.5, travel);
  assert.equal(at(1.5), 1.2);
  assert.equal(at(2), 1.7);
});

test("holds the start before the lag and the distance from the pace's end", () => {
  const at: (t: number, film?: number) => number = prepareTimedProgress(PACE, 3, 0.5, travel);
  assert.equal(at(0), 0.2);
  assert.equal(at(0.5), 0.2);
  assert.equal(at(3.5), 3);
  assert.equal(at(9, 1), 3);
});

test("follows the travel's share of the distance on a film clock", () => {
  const at: (t: number, film?: number) => number = prepareTimedProgress(PACE, 3, 0.5, travel);
  assert.equal(at(1.5, 2), 1.5);
  // The share is capped at the whole distance.
  assert.equal(at(1.5, 6), 3);
});
