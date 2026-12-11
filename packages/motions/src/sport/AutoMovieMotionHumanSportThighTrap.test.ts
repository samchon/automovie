import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IAutoMovieMotionHumanThighTrap } from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { AutoMovieMotionHumanSport } from "./AutoMovieMotionHumanSport";
import { readMotionFinding } from "../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../internal/test/motions/requireMotionValue";

/**
 * The ball meets the active thigh and the other sole stays planted.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The fixture names the raised side and defines the approach, receive and return.
 * @evidence contracts/development/testing.md#behavioral-verification The plan composes the public support and strike commands and publishes its trap cue.
 * @evidence contracts/development/testing.md#independent-expectations The first three authored durations total 0.5 s and the concrete front surface lies on the right upper leg.
 */
test("fits a left bearing sole while the right thigh damps the ball at the trap cue", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const standing = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} };
  const raised = { ...standing, joints: { rightUpperLeg: [85, 0, 0] } } as const;
  const params: IAutoMovieMotionHumanThighTrap = {
    side: "right",
    ball: "football",
    share: 0.6,
    gather: { seconds: 0.125, posture: standing },
    lift: { seconds: 0.25, posture: raised },
    receive: { seconds: 0.125, posture: raised },
    lower: { seconds: 0.25, posture: standing },
    settle: { seconds: 0.125, posture: standing },
  };
  const context = motionActionContext(body, params);
  const base = vi.spyOn(AutoMovieMotionHumanBase, "support").mockReturnValue({ success: true, value: prepareHumanPart({}) });
  const strike = vi.spyOn(AutoMovieMotionHumanCustody, "strike").mockReturnValue({ success: true, value: prepareHumanPart({}) });
  try {
    const plan = requireMotionValue(AutoMovieMotionHumanSport.thighTrap(context));
    const contact = strike.mock.lastCall?.[1];
    assert.deepEqual(contact?.effector, { type: "segment", link: "rightUpperLeg", share: 0.6, face: "front" });
    assert.equal(contact?.contact, "sphere");
    assert.deepEqual(contact?.aim, { type: "deflect", restitution: 0 });
    assert.deepEqual(base.mock.lastCall?.[1].contacts.map(({ effector, start, end }) => [
      effector.type === "foot" ? effector.side : effector.type, start, end,
    ]), [["left", undefined, undefined], ["right", undefined, "lift"], ["right", "feetDown", undefined]]);
    assert.equal(plan.decisive, "trap");
    assert.equal(plan.events.find(({ name }) => name === "trap")?.time, 0.5);
    const declined: ReturnType<typeof AutoMovieMotionHumanSport.thighTrap> = AutoMovieMotionHumanSport.thighTrap({ ...context, params: { ...params, share: 1 } });
    assert.equal(readMotionFinding(declined).axis, "share");
    assert.equal(declined.value, null);
  } finally {
    base.mockRestore();
    strike.mockRestore();
  }
});
