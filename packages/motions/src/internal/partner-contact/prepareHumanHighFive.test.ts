import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionMeeting,
} from "@automovie/interface";

import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanHighFive } from "./prepareHumanHighFive";
import { readMotionFinding } from "../test/motions/readMotionFinding";

describe("prepareHumanHighFive", () => {
  test("reaches the shared meeting frame at 'meet', holds through 'rebound', and opens stand/touch/walk cuts", async () => {
    const body = await humanFixtureBody("m-average");
    const meeting: IAutoMovieMotionMeeting = {
      kind: "fistBump",
      frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
      contacts: {
        initiator: { x: -0.15, y: 1.25, z: 0.32 },
        responder: { x: -0.15, y: 1.25, z: 0.32 },
      },
      normals: {
        initiator: { x: 0, y: 0, z: 1 },
        responder: { x: 0, y: 0, z: -1 },
      },
      instants: { ready: 0, stroke: 0.55, relax: 0.67 },
      roles: [
        { name: "initiator", subject: "ann" },
        { name: "responder", subject: "bob" },
      ],
      solid: true,
    };

    const context = motionActionContext<IAutoMovieMotionHumanHighFive.IParams>(
      body,
      { partner: "bob", kind: "fist", hand: "right" },
      { subject: "ann", meeting: () => ({ success: true, value: meeting }) },
    );
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanHighFive(context));

    assert.equal(prepared.decisive, "meet");
    const meetTime = prepared.events.find((e) => e.name === "meet")?.time;
    const reboundTime = prepared.events.find((e) => e.name === "rebound")?.time;
    assert.ok(meetTime !== undefined && reboundTime !== undefined);
    assert.ok(Math.abs(meetTime - 0.55) <= 1e-12);
    assert.ok(Math.abs(reboundTime - 0.67) <= 1e-12);
    assert.ok(prepared.end > reboundTime);
    assert.ok(prepared.interrupts?.stand !== undefined);
    assert.ok(prepared.interrupts?.touch !== undefined);
    assert.ok(prepared.interrupts?.walk !== undefined);
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, prepared);
    const entered = context.entry.posture;
    // The middle knuckle must be flexed at both ends of the shared dwell.
    for (const time of [reboundTime, meetTime, (meetTime + reboundTime) / 2, meetTime]) {
      const pose = read(time, [], undefined, entered);
      assert.ok(nclose(pose.joints.rightMiddleProximal?.[0] ?? 0, 85, 1e-6));
    }
    const final = read(prepared.end, [], undefined, entered);
    assert.ok(nclose(final.joints.rightMiddleProximal?.[0] ?? 0,
      entered.joints.rightMiddleProximal?.[0] ?? 0, 1e-6));

    const refused: ReturnType<typeof prepareHumanHighFive> = prepareHumanHighFive(
      motionActionContext<IAutoMovieMotionHumanHighFive.IParams>(
        body,
        { partner: "bob", kind: "fist", hand: "right", at: { x: 0, y: 1.5, z: 3.5 } },
        { subject: "ann", meeting: () => ({ success: true, value: meeting }) },
      ),
    );
    assert.equal(readMotionFinding(refused).kind, "reach");

    // An upright palm releases the striking arm from the entered support and
    // keeps the shared family, decisive contact and relax cuts.
    const upright: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanHighFive(
      motionActionContext<IAutoMovieMotionHumanHighFive.IParams>(
        body,
        { partner: "bob", kind: "high", hand: "right" },
        { subject: "ann", meeting: () => ({ success: true, value: meeting }) },
      ),
    ));
    assert.equal(upright.family, "highFive");
    assert.equal(upright.decisive, "meet");
    assert.deepEqual(Object.keys(upright.interrupts ?? {}).sort(), ["stand", "touch", "walk"]);

    // Each side's declaration releases only its own arm: the kept arm holds
    // the entered pose exactly, and the meeting is read once per occurrence.
    for (const [hand, kept] of [["left", "rightUpperArm"], ["right", "leftUpperArm"]] as const) {
      let meetings: number = 0;
      const palmContext = motionActionContext<IAutoMovieMotionHumanHighFive.IParams>(
        body,
        { partner: "bob", kind: "high", hand },
        {
          subject: "ann",
          meeting: () => {
            ++meetings;
            return { success: true, value: meeting };
          },
        },
      );
      const palm: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanHighFive(palmContext));
      assert.equal(meetings, 1);
      const palmMeet: number | undefined = palm.events.find((e) => e.name === "meet")?.time;
      assert.ok(palmMeet !== undefined);
      const posture = palmContext.entry.posture;
      const pose = AutoMovieMotionHumanEvaluator.prepareRead(body, palm)(palmMeet, [], undefined, posture);
      const held: readonly number[] = posture.joints[kept] ?? [0, 0, 0];
      const moved: readonly number[] = posture.joints[`${hand}UpperArm`] ?? [0, 0, 0];
      held.forEach((angle, axis) => assert.ok(nclose(pose.joints[kept]?.[axis] ?? 0, angle, 0)));
      assert.ok(moved.some((angle, axis) => !nclose(pose.joints[`${hand}UpperArm`]?.[axis] ?? 0, angle, 1e-6)));
    }

    // Every meeting compiles its own cut table: a later meeting shares no
    // row with an earlier one, whether upright or striking.
    const again: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareHumanHighFive(context));
    for (const [later, earlier] of [[again, prepared], [upright, prepared]] as const) {
      assert.equal(Object.getPrototypeOf(later.interrupts), null);
      assert.deepEqual(later.interrupts, earlier.interrupts);
      assert.notEqual(later.interrupts, earlier.interrupts);
      assert.notEqual(later.interrupts.stand, earlier.interrupts.stand);
    }
  });
});
