import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Pins a linked follower's delayed foot plants and current hand contact.
 *
 * Scenarios:
 *
 * 1. The leader starts its placed walk on one clock. The follower holds
 *    the leader's palm while its stance replays on the follower's clock.
 * 2. Early release conflicts with the delayed closing foot plant.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two clocks, retained hand contact and incompatible release.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the linked part through public authoring and compares displayed palm and root positions in shuffled order.
 * @evidence contracts/development/testing.md#independent-expectations The authored delay fixes the event offset, the opening marks fix the stance displacement, and the leader's present palm fixes the retained contact.
 */
export async function test_motions_authoring_step_follow_timed_link(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const leader = motionActionContext(body, {}, { subject: "leader", offset: 8 });
  const leaderPhases = AutoMovieMotionHumanPhases.sequence(leader, { phases: [
    { name: "wait", length: 0.5, fixed: true },
    { name: "walk", length: 3, fixed: true },
  ] });
  const leaderBase = AutoMovieMotionHumanStep.locomote(leader, {
    phases: leaderPhases,
    mode: "walk",
    path: [{ x: 0, y: 0, z: 1.25 }],
    armSwing: 0,
    start: "walk",
    end: "end",
  });
  const raised: IAutoMovieMotionHumanPosture = {
    ...leader.entry.posture,
    joints: { leftLowerArm: [65, 0, 0] },
    limbs: {},
  };
  const arm = AutoMovieMotionHumanPose.keys(leader, {
    phases: leaderPhases,
    channels: ["leftArm"],
    keys: [{ time: "start", posture: raised }, { time: "end", posture: raised }],
  });
  const leaderMotion = AutoMovieMotionHumanAuthoring.prepare(leader, {
    phases: leaderPhases, base: leaderBase, parts: [arm],
  });
  const placed: IAutoMovieMotionHumanPlacedAction = {
    subject: leader.subject, name: "walk", family: "walk", params: {},
    motion: leaderMotion, offset: leader.offset, entryTime: leader.offset,
    end: leader.offset + leaderMotion.end,
  };
  const readLeader = AutoMovieMotionHumanEvaluator.prepareRead(body, leaderMotion);
  const display = motionActionContext.prepareDisplay(body);
  function leaderAt(t: number): IAutoMovieMotionHumanPosture {
    return readLeader(Math.min(t, leaderMotion.end - 1e-9), [], undefined, leader.entry.posture);
  }
  function palm(at: IAutoMovieMotionHumanPosture, side: "left" | "right"): IAutoMovieVector3 {
    const bone = display(at).bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    const region: "palmLeft" | "palmRight" = side === "left" ? "palmLeft" : "palmRight";
    return AutoMovieEngineRigidTransform.preparePoint(AutoMovieEngineRigidTransform.bone(bone))(
      body.surfaces.regions[region].point,
    );
  }
  const leaderOpening: IAutoMovieMotionHumanPosture = leaderAt(0.5);
  const target: IAutoMovieVector3 = palm(leaderOpening, "left");
  const restShoulder: IAutoMovieVector3 = display(leader.entry.posture)
    .bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const spacing: IAutoMovieVector3 = {
    x: target.x - restShoulder.x + Math.sign(target.x - leaderOpening.root.x) * 0.18,
    y: 0,
    z: target.z - restShoulder.z - 0.12,
  };
  const follower = motionActionContext(body, {}, {
    subject: "follower", offset: 8.25, at: spacing,
    actions: { walk: placed },
    partners: [{ subject: leader.subject, body, plan: {
      end: placed.end, events: [], contacts: [],
      posture: (film: number): IAutoMovieMotionHumanPosture => leaderAt(film - leader.offset),
    } }],
  });
  const delay: number = 0.125;
  const phases = AutoMovieMotionHumanPhases.sequence(follower, { phases: [
    { name: "wait", length: 0.25, fixed: true },
    { name: "link", length: 3, fixed: true },
    { name: "settle", length: 0.5, fixed: true },
  ] });
  const props = {
    phases, partner: leader.subject, anchor: "walk", delay, role: "follow", start: "link",
    holds: [{ kind: "bear", effector: { type: "hand", side: "right" }, on: { type: "site", site: "palmLeft" } }],
  } as const;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanMeeting.link(follower, props);
  const base = AutoMovieMotionHumanBase.entered(follower, { phases });
  const motion = AutoMovieMotionHumanAuthoring.prepare(follower, { phases, base, parts: [part] });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const frames = motion.inputs.map(({ target }) => AutoMovieMotionHumanFrame.prepareSample(follower, { target }));
  const marks: readonly IAutoMovieMotionEvent[] = leaderMotion.events.filter(
    ({ name }): boolean => /(?:ToeOff|HeelStrike)\d+$/.test(name),
  );
  TestValidator.predicate("every displayed follower footfall keeps the authored lag",
    marks.length > 0 && marks.length === part.events.length &&
    marks.every(({ name, time }): boolean => part.events.some((event): boolean =>
      event.name === name && nclose(
        event.time + follower.offset, time + leader.offset + delay, 1e-9,
      ),
    )),
  );
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(follower.entry.posture.root, leaderOpening.root);
  for (const t of [2.4, 0.29, 1.4, 3.5, 0.42, phases.end, 1.4]) {
    const at: IAutoMovieMotionHumanPosture = read(t, frames.map((frame) => frame(t)), undefined, follower.entry.posture);
    const leaderTime: number = t + follower.offset - leader.offset;
    const source: IAutoMovieMotionHumanPosture = leaderAt(Math.max(0.5, leaderTime - delay));
    TestValidator.predicate(`the stance follows the delayed root at ${t} s`,
      vclose(at.root, AutoMovieEngineVector3.add(source.root, shift), AutoMovieEngineFilmTolerance.REFINEMENT),
    );
    TestValidator.predicate(`the palm stays on the current leader at ${t} s`,
      vclose(palm(at, "right"), palm(leaderAt(leaderTime), "left"), AutoMovieEngineFilmTolerance.SITE),
    );
  }
  const early = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanMeeting.link(follower, { ...props, end: "settle" }),
  );
  TestValidator.predicate("release must admit the delayed ending plant",
    early?.kind === "parameter" && early.axis === "end",
  );
}
