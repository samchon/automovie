import type { IAutoMovieMotionHumanWalkPace } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkPace } from "./IWalkPace";
import { fitWalkPaceTravelled } from "./fitWalkPaceTravelled";

function travel(t: number): number {
  return Math.min(1, t / 4);
}

const PROPS: IAutoMovieMotionHumanWalkPace.IProps = {
  distance: 3,
  speed: 1,
  ratio: 0.4,
  period: (t: number): number => t,
  travel,
};

test("closes at the first strike once the whole way is gone, at the asked period", () => {
  // At 0.8 s the closing strike of n steps falls at 0.25 + 0.4·0.8 + 0.8 n:
  // 3.77 s for four (94% of the way), 4.57 s for five.
  const pace: IWalkPace = fitWalkPaceTravelled(PROPS, travel, 0.8);
  assert.equal(pace.period, 0.8);
  assert.equal(pace.steps, 5);
  assert.ok(travel(pace.last) >= 1 - 1e-9);
  assert.ok(travel(pace.last - pace.period) < 1 - 1e-9);
  assert.equal(pace.progress(2), 1.5);
  assert.equal(pace.progress(pace.last), 3);
});

test("takes two steps for a way gone before the second strike", () => {
  function quick(t: number): number {
    return Math.min(1, t);
  }
  assert.equal(fitWalkPaceTravelled({ ...PROPS, travel: quick }, quick, 0.8).steps, 2);
});
