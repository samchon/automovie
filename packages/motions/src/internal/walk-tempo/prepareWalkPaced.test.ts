import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkStationPlan } from "./IWalkStationPlan";
import { prepareWalkPaced } from "./prepareWalkPaced";

/** Rounding of a few linear products, seconds. */
const ROUNDING: number = 1e-12;

/**
 * A 2 s plan with `strike` at a quarter, a plant over its second quarter and
 * its contact, the event `touch`, at 1.5 s. The root's x is the plan second.
 */
const PLAN: IWalkStationPlan = {
  end: 2,
  events: [
    { name: "strike", time: 0.5 },
    { name: "touch", time: 1.5 },
  ],
  contacts: [
    { part: "leftFoot", kind: "plant", start: 0.5, end: 1, support: { kind: "ground" } },
  ],
  contact: "touch",
  posture: (seconds: number): IAutoMovieMotionHumanPosture => ({
    root: { x: seconds, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  }),
};

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= ROUNDING, `${actual} vs ${expected}`);
}

describe("prepareWalkPaced", () => {
  // Half-second entries 0, 0, 0.5, 1, 1, 2: a late start, a stand at plan 1 s
  // and a hurry to the end.
  const paced: IWalkStationPlan = prepareWalkPaced(PLAN, 0.5, [0, 0, 0.5, 1, 1, 2]);

  test("reads the plan at the second the table interpolates linearly", () => {
    near(paced.end, 2.5);
    near(paced.posture(0.75).root.x, 0.25);
    near(paced.posture(1.6).root.x, 1);
    near(paced.posture(2.25).root.x, 1.5);
  });

  test("moves events and contact windows to the first film second that reaches them", () => {
    // The strike at plan 0.5 s is first reached at film 1 s; the plant's
    // start at plan 1 s at film 1.5 s, share 0.6; its end stays at plan 2 s.
    near(paced.events[0]!.time, 1);
    near(paced.contacts[0]!.start, 0.6);
    near(paced.contacts[0]!.end, 1);
    near(paced.events[1]!.time, 2.25);
    assert.equal(paced.contact, "touch");
  });

  test("returns the plan unchanged on a table of one entry", () => {
    assert.equal(prepareWalkPaced(PLAN, 0.5, [0]), PLAN);
  });
});
