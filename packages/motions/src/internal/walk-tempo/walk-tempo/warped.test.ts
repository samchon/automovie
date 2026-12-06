import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IWalkStationPlan } from "../IWalkStationPlan";
import { warped } from "./warped";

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

function near(plan: IWalkStationPlan, expected: readonly number[]): void {
  const actual: number[] = plan.events.map(({ time }) => time);
  assert.equal(actual.length, expected.length);
  actual.forEach((time: number, i: number): void =>
    assert.ok(Math.abs(time - expected[i]!) <= 1e-12, `${actual} vs ${expected}`),
  );
}

describe("warped", () => {
  test("keeps every strike where each step lasts its planned seconds", () => {
    near(warped(PLAN, (_: number, planned: number): number => planned), [0.5, 1.5, 2.5]);
  });

  test("moves each later strike by the steps before it", () => {
    // Steps of 0.8 s and 1.3 s from the first strike at 0.5 s.
    near(
      warped(PLAN, (index: number): number => (index === 0 ? 0.8 : 1.3)),
      [0.5, 1.3, 2.6],
    );
  });

  test("returns a plan naming fewer than two strikes itself", () => {
    const single: IWalkStationPlan = { ...PLAN, events: PLAN.events.slice(0, 1) };
    assert.equal(warped(single, (): number => 0.5), single);
  });
});
