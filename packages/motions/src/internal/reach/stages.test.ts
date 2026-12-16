import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import { observeHumanReach } from "../reach-placement/observeHumanReach";
import { prepareHumanReachTrajectoryArmResult } from "../reach-placement/prepareHumanReachTrajectoryArmResult";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { goalAtEntry } from "./goalAtEntry";
import { stages } from "./stages";

test("a palm faces the partner at both clearance keys and lies flat throughout contact", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"), {},
  );
  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
    AutoMovieMotionHumanPhases.of(context, { approach: 1, hold: 1, release: 1 }),
  );
  const entry: ReturnType<typeof goalAtEntry> = goalAtEntry(context, "rightArm", "right");
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    prepareOffset(context.body, "right", "palm", "flat")().normal,
  );
  const site: IAutoMovieVector3 = { x: 0.2, y: 1.2, z: 0.3 };
  const plan: NonNullable<ReturnType<typeof stages>["value"]> = requireMotionValue(stages(
    context,
    {
      phases,
      keep: { subjects: [], onPartner: { kind: "person", subject: "b", region: "shoulderLeft" } },
      stages: [{
        type: "goal", start: "contact", end: "release", touch: true,
        goal: {
          effector: { type: "hand", side: "right", surface: "palm" },
          target: { type: "world", transform: { ...ORIGIN, position: site } },
          align: "contact",
          freedom: { type: "slab", normal },
          setback: 0.08, retreat: 0.06,
        },
      }],
      back: "end",
    },
    "right", "arm", "flat", entry.point, [], [],
    (props): ReturnType<Parameters<typeof stages>[8]> =>
      prepareHumanReachTrajectoryArmResult(context, props),
  ));
  const start: number = phases.time("contact");
  const end: number = phases.time("release");
  assert.ok(plan.ready < start && end < plan.relax);
  for (const t of [plan.relax, start, (start + end) / 2, plan.ready, end,
    (plan.ready + start) / 2, (end + plan.relax) / 2, start]) {
    const goal: IAutoMovieHumanLimbGoal = requireMotionValue(
      observeHumanReach(plan.read, context.entry.posture, t),
    );
    assert.ok(goal.contact && goal.rotation);
    const palm: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      goal.point, AutoMovieCoreQuaternion.rotateVector(goal.rotation, goal.contact),
    );
    const gap: number = palm.y - site.y;
    assert.ok(Math.abs(palm.x - site.x) < 1e-9 && Math.abs(palm.z - site.z) < 1e-9);
    if (t >= start && t <= end) {
      assert.ok(Math.abs(gap) < 1e-9);
      assert.equal(goal.freedom?.type, "slab");
      const facing: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(goal.rotation, normal);
      assert.ok(Math.abs(facing.y + 1) < 1e-9);
    } else {
      const clearance: number = t < start ? 0.08 : 0.06;
      assert.ok(gap > 0 && gap <= clearance + 1e-9);
      assert.ok(goal.freedom?.type === "cone");
      assert.ok(goal.freedom.to > 0 && goal.freedom.to <= 90);
      if (t === plan.ready || t === plan.relax)
        assert.ok(Math.abs(gap - clearance) < 1e-9);
      else assert.ok(goal.freedom.to < 90);
    }
    const direct: IAutoMovieHumanLimbGoal = plan.read(context.entry.posture, t);
    assert.equal(direct.freedom?.type, goal.freedom.type);
    if (direct.freedom?.type === "cone" && goal.freedom.type === "cone")
      assert.ok(Math.abs(direct.freedom.to - goal.freedom.to) < 1e-9);
  }
});

test("a trace preserves the refusal of its moving hand goal", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"), {},
  );
  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(AutoMovieMotionHumanPhases.of(
    context, { approach: 0.5, hold: 1.5, release: 0.5 },
  ));
  const goal: ReturnType<typeof goalAtEntry> = goalAtEntry(context, "rightArm", "right");
  const lost: IAutoMovieMotionError = toHumanMotionError({
    kind: "affordance", axis: "target", value: "panel",
    reason: "the sliding panel left the hand", fix: "finish the trace earlier",
  }, 1);
  function observe(): ReturnType<NonNullable<HumanReachTrajectoryRead["observe"]>> {
    return { success: false, value: null, errors: [lost] };
  }
  const hand: HumanReachTrajectoryRead = Object.assign((): typeof goal => goal, { observe });
  const prepared: ReturnType<typeof stages> = stages(
    context,
    {
      phases,
      stages: [{
        type: "trace", frame: { type: "world", transform: ORIGIN },
        start: "contact", end: "release", effector: { type: "hand", side: "right" },
        path: {
          type: "polyline",
          points: [{ x: 0, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }],
        },
      }],
    },
    "right", "arm", "relaxed", goal.point, [], [],
    (): ReturnType<Parameters<typeof stages>[8]> => ({ success: true, value: hand }),
  );
  assert.ok(prepared.success);
  const read: ReturnType<NonNullable<HumanReachTrajectoryRead["observe"]>> =
    observeHumanReach(prepared.value.read, context.entry.posture, 1);
  assert.equal(read.success, false);
  assert.equal(read.value, null);
  assert.deepEqual(read.errors, [lost]);
});

/**
 * A trace runs along its path in the frame it names, whatever turn lays the
 * hand on that frame.
 *
 * Scenarios:
 *
 * 1. A right index tip traces along +X of the performer's own left palm
 *    socket, a socket frame the hand is laid on with its forward on +X: the
 *    wrist moves along that frame's +X, in `contact` and in `frame`.
 * 2. The same path in a world frame copying that socket's transform moves the
 *    wrist the same way.
 */
test("a trace on a socket's frame runs along the frame's own axes", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"), {},
  );
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(AutoMovieMotionHumanPhases.of(
    context, { approach: 0.5, hold: 1.5, release: 0.5 },
  ));
  const begins: number = phases.time("contact");
  const ends: number = phases.time("release");
  const entry: ReturnType<typeof goalAtEntry> = goalAtEntry(context, "rightArm", "right");
  const palm: IAutoMovieMotionFrameTarget = { type: "site", site: "palmLeft" };
  const socket: IAutoMovieRigidTransform = requireMotionValue(prepareHumanFrame(context, palm)(
    (): IAutoMovieMotionHumanPosture => posture,
  ).at(begins));
  const along: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    socket.rotation,
    { x: 1, y: 0, z: 0 },
  );
  for (const frame of [palm, { type: "world", transform: socket }] as const satisfies readonly IAutoMovieMotionFrameTarget[])
    for (const align of ["contact", "frame"] as const) {
      const plan: NonNullable<ReturnType<typeof stages>["value"]> = requireMotionValue(stages(
        context,
        {
          phases,
          stages: [{
            type: "trace", frame, align,
            start: "contact", end: "release",
            effector: { type: "hand", side: "right", surface: "indexTip" },
            path: {
              type: "polyline",
              points: [{ x: 0, y: 0, z: 0 }, { x: 0.05, y: 0, z: 0 }],
            },
          }],
        },
        "right", "arm", "relaxed", entry.point, [], [],
        (props): ReturnType<Parameters<typeof stages>[8]> =>
          prepareHumanReachTrajectoryArmResult(context, props),
      ));
      const from: IAutoMovieHumanLimbGoal = requireMotionValue(observeHumanReach(plan.read, posture, begins));
      const to: IAutoMovieHumanLimbGoal = requireMotionValue(observeHumanReach(plan.read, posture, ends));
      const moved: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(to.point, from.point);
      assert.ok(AutoMovieCoreVector3.length(moved) > 0.01, `${frame.type} ${align} moved`);
      const off: number = (AutoMovieCoreVector3.angleBetween(moved, along) * 180) / Math.PI;
      assert.ok(
        off <= AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
        `${frame.type} ${align} trace ${off.toFixed(3)} deg off the frame's +X`,
      );
    }
});
