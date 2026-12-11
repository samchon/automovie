import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IAutoMovieMotionFrameTarget, IAutoMovieMotionHumanHammerTurn } from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanSport } from "./AutoMovieMotionHumanSport";
import { isHumanMotionAbort } from "../internal/human-refusal-diagnostics/humanMotionAbort";

/**
 * Each full hammer turn transfers through a heel and a ball before release.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The fixture names the entered implement, fixed sockets and unwrapped body yaw.
 * @evidence contracts/development/testing.md#behavioral-verification The public template composes distinct planted and pivot support windows and releases the implement with the fitted motion.
 * @evidence contracts/development/testing.md#independent-expectations One 0.25 s wind-up and six 0.125 s phases put the two-turn release at 1 s.
 */
test("lays heel-ball turns and releases the implement at the grip's measured rate", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const posture = (yaw: number) => ({ yaw, pitch: 0, roll: 0, lift: 0, joints: {} });
  const target: IAutoMovieMotionFrameTarget = {
    type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const beat = (yaw: number) => ({ seconds: 0.125, posture: posture(yaw), target });
  const params: IAutoMovieMotionHumanHammerTurn = {
    pivot: "left",
    windup: { seconds: 0.25, posture: posture(0) },
    turns: [
      { heel: beat(120), ball: beat(240), plant: beat(360) },
      { heel: beat(480), ball: beat(600), plant: beat(720) },
    ],
    recovery: { seconds: 0.25, posture: posture(750) },
    release: true,
    implement: { prop: "hammer", hand: "right", support: "handle", freedom: { type: "fixed" } },
  };
  const context = motionActionContext(body, params, { holds: { right: "hammer" } });
  const base = vi.spyOn(AutoMovieMotionHumanBase, "support").mockReturnValue({ success: true, value: prepareHumanPart({}) });
  const grip = vi.spyOn(AutoMovieMotionHumanGrip, "on").mockReturnValue({ success: true, value: prepareHumanPart({}) });
  const open = vi.spyOn(AutoMovieMotionHumanHand, "shape").mockReturnValue(prepareHumanPart({}));
  const launch = vi.spyOn(AutoMovieMotionHumanCustody, "launch").mockImplementation((_, input) => prepareHumanPart({
    launches: [{
      prop: input.prop, time: input.phases.time(input.time),
      point: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 1, z: 3 },
    }],
  }));
  try {
    const plan = requireMotionValue(AutoMovieMotionHumanSport.hammerTurn(context));
    assert.deepEqual(base.mock.lastCall?.[1].contacts.filter(({ kind }) => kind === "pivot").map(({ effector }) =>
      effector.type === "foot" ? [effector.side, effector.point] : [],
    ), [["left", "heel"], ["left", "ball"], ["left", "heel"], ["left", "ball"]]);
    assert.equal(base.mock.lastCall?.[1].keys?.find(({ time }) => time === "plant1")?.stop, false);
    assert.equal(grip.mock.lastCall?.[1].side, "left");
    assert.equal(grip.mock.lastCall?.[1].release, "release");
    assert.deepEqual(launch.mock.lastCall?.[1].aim, { type: "inherit" });
    assert.equal(plan.decisive, "release");
    assert.deepEqual(plan.launches.map(({ prop, time }) => [prop, time]), [["hammer", 1]]);
    assert.throws(
      () => AutoMovieMotionHumanSport.hammerTurn({
        ...context, params: { ...params, turns: [{ heel: beat(90), ball: beat(180), plant: beat(270) }] },
      }),
      (error: unknown) => isHumanMotionAbort(error) && error.axis === "turns[0]",
    );
  } finally {
    launch.mockRestore();
    open.mockRestore();
    grip.mockRestore();
    base.mockRestore();
  }
});
