import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieMotionHumanReach } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
} from "../../../../index";
import { prepareFrameRead } from "../../../../internal/hand-placement/human-hand/prepareFrameRead";
import { prepareStandPosture } from "../../../../internal/locomotion/prepareStandPosture";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanClearance } from "../contact/AutoMovieMotionHumanClearance";

/** The tall pair's forearms intersect on the unguarded shoulder-relative reach. */
test("keep routes the tall performer's arm around the partner to the same palm cue", async () => {
  const body = await humanFixtureBody("m-tall");
  const stand = prepareStandPosture(body);
  const rest = stand({ x: 0, y: 0, z: 0 }, 0);
  const pose = motionActionContext(body, {}, { posture: rest }).entry.pose;
  const shoulder = body.poseResolution.prepareBones(["rightUpperArm"])
    .map(pose)[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
  const partner = stand({ x: shoulder.x - 0.3, y: 0, z: 0.3 }, 0);
  const context = motionActionContext(body, {}, {
    posture: rest,
    partners: [{
      subject: "b", body,
      plan: { end: 2, events: [], contacts: [], posture: () => partner },
    }],
  });
  const phases = requireMotionValue(AutoMovieMotionHumanPhases.of(
    context, { approach: 0.8, hold: 0.4 },
  ));
  const arm: IAutoMovieMotionHumanReach.IArm<string> = {
    side: "right", phases, start: "start",
    stages: [{
      type: "goal", start: "contact", end: "end",
      goal: {
        effector: { type: "hand", side: "right" },
        target: {
          type: "world",
          transform: {
            position: { x: shoulder.x, y: shoulder.y - 0.15, z: shoulder.z + 0.5 },
            rotation: AutoMovieCoreQuaternion.identity(),
          },
        },
      },
    }],
  };
  const subjects = [{ type: "performer", subject: "b" }] as const;
  const query = AutoMovieMotionHumanClearance.prepareQuery(context, {
    parts: ["rightUpperArm", "rightLowerArm", "rightHand"], subjects,
  });
  const palm = prepareFrameRead(body, "right", "palm", "relaxed");
  const bones = body.poseResolution.prepareBones(palm.requiredBones());
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function measure(props: IAutoMovieMotionHumanReach.IArm<string>) {
    const part = requireMotionValue(AutoMovieMotionHumanReach.arm(context, props));
    const prepared = requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    }));
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, prepared);
    const arrival = read(phases.time("contact"), [], undefined, rest);
    let gap = Infinity;
    const frames = Math.round(phases.end * 30);
    for (let k = 0; k <= frames; ++k) {
      const t = k * phases.end / frames;
      const pairs = requireMotionValue(query(read(t, [], undefined, rest), t));
      assert.equal(pairs.length, 3);
      for (const pair of pairs) gap = Math.min(gap, pair.distance);
    }
    return { gap, point: palm.read(bones.map(display(arrival))).point };
  }
  const clearance = 0.05;
  const plain = measure(arm);
  const kept = measure({ ...arm, keep: { subjects, clearance } });
  assert.ok(plain.gap < 0, "the unguarded reach crosses the partner");
  // Retain the film skin and 5 mm capsule probe sag of the reach contract.
  assert.ok(kept.gap >= clearance - AutoMovieCoreFilmTolerance.SELF - 0.005);
  // Each plan must reach the same nominal cue within its 1 cm disc.
  assert.ok(AutoMovieCoreVector3.distance(plain.point, kept.point) < 0.02);
});
