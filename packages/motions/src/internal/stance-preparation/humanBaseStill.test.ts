import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanBaseStill } from "./humanBaseStill";

describe("humanBaseStill", () => {
  test("holds the exact borrowed posture over [0, end] with copied contacts and no events", () => {
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 1, y: 0.9, z: -2 },
      yaw: 45,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const contacts = [
      { part: "leftFoot" as const, kind: "plant" as const, start: 0, end: 1, support: { kind: "ground" as const } },
    ];
    const plan = humanBaseStill(2.5, posture, contacts);
    assert.equal(plan.end, 2.5);
    assert.deepEqual(plan.events, []);
    assert.deepEqual(plan.still, { start: 0, end: 2.5 });
    assert.deepEqual(plan.contacts, contacts);
    assert.notEqual(plan.contacts, contacts);
    // Returns the borrowed posture reference at every sample time.
    assert.equal(plan.posture(0), posture);
    assert.equal(plan.posture(1.25), posture);
    assert.equal(plan.posture(2.5), posture);
  });
});
