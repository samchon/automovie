import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkStationPlan } from "./IWalkStationPlan";
import { WALK_TEMPO_HOLD } from "./WALK_TEMPO_HOLD";
import { walkTempo } from "./walkTempo";

/** Three heel strikes a second apart, left first, in a 3 s plan. */
const PLAN: IWalkStationPlan = {
  end: 3,
  events: [
    { name: "leftHeelStrike0", time: 0.5 },
    { name: "rightHeelStrike1", time: 1.5 },
    { name: "leftHeelStrike2", time: 2.5 },
  ],
  contacts: [],
  posture: (seconds: number): IAutoMovieMotionHumanPosture => ({
    root: { x: seconds, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  }),
};

function strikes(plan: IWalkStationPlan): number[] {
  return plan.events.map(({ time }) => time);
}

function near(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((time: number, i: number): void =>
    assert.ok(Math.abs(time - expected[i]!) <= 1e-12, `${actual} vs ${expected}`),
  );
}

describe("walkTempo", () => {
  test("stretches each step by its own share and keeps the first strike", () => {
    near(strikes(walkTempo(PLAN, (index: number): number => (index === 0 ? 0.1 : -0.05))), [
      0.5, 1.6, 2.55,
    ]);
  });

  test("holds a share within the walk's hold either way", () => {
    near(strikes(walkTempo(PLAN, (index: number): number => (index === 0 ? 1 : -1))), [
      0.5,
      1.5 + WALK_TEMPO_HOLD,
      2.5,
    ]);
  });

  test("cuts steps standing on the spared leg short and draws the others out", () => {
    // The first step begins with the left strike; the second with the right.
    near(strikes(walkTempo(PLAN, (): number => 0, { side: "left", share: 0.1 })), [
      0.5, 1.4, 2.5,
    ]);
  });

  test("returns a plan with fewer than two strikes as it is", () => {
    const single: IWalkStationPlan = { ...PLAN, events: PLAN.events.slice(0, 1) };
    assert.equal(walkTempo(single, (): number => 0.1), single);
  });
});
