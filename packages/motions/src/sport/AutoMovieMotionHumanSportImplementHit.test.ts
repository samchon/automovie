import { requireMotionValue } from "../internal/test/motions/requireMotionValue";
import { readMotionFinding } from "../internal/test/motions/readMotionFinding";
import assert from "node:assert/strict";
import { type MockInstance, test, vi } from "vitest";

import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../authoring/AutoMovieMotionHumanTrunk";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { AutoMovieMotionHumanSport } from "./AutoMovieMotionHumanSport";

/**
 * Each two-handed implement stroke names its model site and one decisive hit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The plan cases distinguish the club face and baseball sweet spot and the putt's level launch.
 * @evidence contracts/development/testing.md#behavioral-verification Observes lead, support and ball commands through the public sporting law.
 * @evidence contracts/development/testing.md#independent-expectations The second grip precedes the stroke, and impact lands at the sum of preparation and swing.
 */
test("places club and bat faces on the same clock as their ball contact", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const tool: IAutoMovieMotionHumanProp = {
    subject: "tool",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieEngineQuaternion.identity() },
    points: {},
  };
  const stage: AutoMovieMotionHumanSport.IImplementImpact = {
    tool: tool.subject,
    ball: "ball",
    support: { site: "supportGrip", freedom: { type: "fixed" } },
    target: { type: "world", transform: tool.frame },
    ready: 0.25,
    swing: 0.125,
    recovery: 0.5,
    speed: 3,
    follow: 0.1,
    velocity: { x: 0, y: 0, z: 3 },
  };
  const full = {
    windup: {},
    turn: { backswing: -30, finish: 30, finishAfter: 0.25 },
  };
  const rows = [
    [{ ...stage, kind: "golfPutt" }, "face"],
    [{ ...stage, ...full, kind: "golfDrive" }, "face"],
    [{ ...stage, ...full, kind: "baseballHit" }, "strike"],
  ] as const satisfies readonly (readonly [AutoMovieMotionHumanSport.ImplementHit, string])[];
  const call = (params: AutoMovieMotionHumanSport.ImplementHit): ReturnType<typeof AutoMovieMotionHumanSport.implementHit> =>
    AutoMovieMotionHumanSport.implementHit(motionActionContext(body, params, {
      holds: { right: tool.subject },
      props: [tool],
    }));
  const reach = vi.spyOn(AutoMovieMotionHumanReach, "strike").mockReturnValue(prepareHumanPart({}));
  const grip: MockInstance<typeof AutoMovieMotionHumanGrip.on> =
    vi.spyOn(AutoMovieMotionHumanGrip, "on").mockReturnValue({
      success: true,
      value: prepareHumanPart({}),
    });
  const strike = vi.spyOn(AutoMovieMotionHumanCustody, "strike").mockReturnValue({ success: true, value: prepareHumanPart({}) });
  const turn = vi.spyOn(AutoMovieMotionHumanTrunk, "turn").mockReturnValue(prepareHumanPart({}));
  try {
    for (const [params, site] of rows) {
      turn.mockClear();
      const plan = requireMotionValue(call(params));
      assert.equal(plan.events.find(({ name }) => name === "impact")?.time, 0.375);
      assert.equal(plan.decisive, "impact");
      assert.deepEqual(reach.mock.lastCall?.[1].goal.effector, { type: "held", prop: "tool", site });
      assert.equal(grip.mock.lastCall?.[1].side, "left");
      assert.equal(grip.mock.lastCall?.[1].time, "ready");
      assert.equal(strike.mock.lastCall?.[1].contact, "sphere");
      assert.equal(turn.mock.calls.length, params.kind === "golfPutt" ? 0 : 2);
    }
    const refusal: ReturnType<typeof call> = call({ ...rows[0][0], velocity: { x: 0, y: 1, z: 3 } });
    assert.equal(readMotionFinding(refusal).axis, "velocity.y");
    assert.equal(refusal.value, null);
  } finally {
    reach.mockRestore();
    grip.mockRestore();
    strike.mockRestore();
    turn.mockRestore();
  }
});
