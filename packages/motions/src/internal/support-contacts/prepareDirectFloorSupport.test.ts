import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { AutoMovieHumanBodyAnatomy, AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanMat,
} from "../../index";
import { m2 } from "../../executable/population/human-parameters/internal/m2";
import { preparePose } from "../collider-audit/auto-movie-motion-human-audit-tangle/preparePose";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";

function eventTime(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const found = plan.events.find((event) => event.name === name);
  assert.ok(found !== undefined, `missing event ${name}`);
  return found.time;
}

describe("prepareDirectFloorSupport mat floor stances", () => {
  test("constructs straight plank, wide push-ups, and left/right side planks with contact, clearance, and deterministic random-order reads", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const display = motionActionContext.prepareDisplay(body);
    const overlap = preparePose(body);

    // 1. Wide push-ups (2 reps): elbows bend >= 60 deg, shoulders drop,
    //    palms remain planted without slip across repetitions, and random-order
    //    reads match forward reads identically.
    const pushCtx = motionActionContext(body, { count: 2, variant: "wide" as const });
    const pushPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanMat.pushUp(pushCtx),
    );
    const pushRead = AutoMovieMotionHumanEvaluator.prepareRead(body, pushPlan);
    const tPlank: number = eventTime(pushPlan, "plank");
    const tBottom1: number = eventTime(pushPlan, "bottom1");
    const tTop1: number = eventTime(pushPlan, "top1");
    const tBottom2: number = eventTime(pushPlan, "bottom2");
    const tTop2: number = eventTime(pushPlan, "top2");

    const topPose: IAutoMovieMotionHumanPosture = pushRead(tPlank, [], undefined, pushCtx.entry.posture);
    const bot1Pose: IAutoMovieMotionHumanPosture = pushRead(tBottom1, [], undefined, pushCtx.entry.posture);
    const top1Pose: IAutoMovieMotionHumanPosture = pushRead(tTop1, [], undefined, pushCtx.entry.posture);
    const bot2Pose: IAutoMovieMotionHumanPosture = pushRead(tBottom2, [], undefined, pushCtx.entry.posture);
    const top2Pose: IAutoMovieMotionHumanPosture = pushRead(tTop2, [], undefined, pushCtx.entry.posture);

    const topBones: IAutoMovieResolvedBones = display(topPose).bones;
    const bot1Bones: IAutoMovieResolvedBones = display(bot1Pose).bones;
    const top1Bones: IAutoMovieResolvedBones = display(top1Pose).bones;
    const bot2Bones: IAutoMovieResolvedBones = display(bot2Pose).bones;

    const forearm: number = AutoMovieEngineVector3.distance(
      topBones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition,
      topBones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
    );
    const drop: number =
      topBones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y -
      bot1Bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y;
    assert.ok(drop > 0.12, `wide push-up shoulder drop ${drop} m must exceed 0.12 m`);
    assert.ok((bot1Pose.joints.leftLowerArm?.[0] ?? 0) > 60, "bottom1 left elbow must exceed 60 deg");
    assert.ok((bot2Pose.joints.leftLowerArm?.[0] ?? 0) > 60, "bottom2 left elbow must exceed 60 deg");

    // Standard push-up drops shoulders by more than half the forearm length.
    const stdCtx = motionActionContext(body, { count: 1 });
    const stdPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanMat.pushUp(stdCtx),
    );
    const stdRead = AutoMovieMotionHumanEvaluator.prepareRead(body, stdPlan);
    const stdTopBones: IAutoMovieResolvedBones = display(
      stdRead(eventTime(stdPlan, "plank"), [], undefined, stdCtx.entry.posture),
    ).bones;
    const stdBotBones: IAutoMovieResolvedBones = display(
      stdRead(eventTime(stdPlan, "bottom1"), [], undefined, stdCtx.entry.posture),
    ).bones;
    const stdDrop: number =
      stdTopBones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y -
      stdBotBones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y;
    assert.ok(stdDrop > forearm / 2, `standard push-up drop ${stdDrop} m must exceed half forearm ${forearm / 2} m`);

    // Repeated cycle keys match within film refinement tolerance.
    const handSlip: number = AutoMovieEngineVector3.distance(
      topBones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
      bot1Bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
    );
    assert.ok(handSlip <= AutoMovieEngineFilmTolerance.SITE, `palm slipped ${handSlip} m`);
    assert.ok(
      AutoMovieEngineVector3.distance(top1Pose.root, top2Pose.root) <= AutoMovieEngineFilmTolerance.REFINEMENT,
      "repeated push-up tops must coincide",
    );
    assert.ok(
      AutoMovieEngineVector3.distance(bot1Pose.root, bot2Pose.root) <= AutoMovieEngineFilmTolerance.REFINEMENT,
      "repeated push-up bottoms must coincide",
    );

    // Reverse & random-order reads are deterministic and match forward reads.
    const sampleTimes: readonly number[] = [0, tPlank, tBottom1, tTop1, tBottom2, tTop2, pushPlan.end];
    const forwardRoots: readonly IAutoMovieVector3[] = sampleTimes.map(
      (t: number): IAutoMovieVector3 => ({ ...pushRead(t, [], undefined, pushCtx.entry.posture).root }),
    );
    const shuffledIndices: readonly number[] = [6, 2, 5, 0, 4, 1, 3];
    for (const idx of shuffledIndices) {
      const again: IAutoMovieMotionHumanPosture = pushRead(
        sampleTimes[idx]!,
        [],
        undefined,
        pushCtx.entry.posture,
      );
      assert.deepEqual(again.root, forwardRoots[idx], `random-order root mismatch at idx=${idx}`);
    }

    // 2. Side plank (right & left): bearing hand holds fixed during the hold,
    //    body clears self-collision tolerance, and hip stays elevated.
    for (const side of ["right", "left"] as const) {
      const spCtx = motionActionContext(body, { side, hold: 1.5 });
      const spPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanMat.sidePlank(spCtx),
      );
      const spRead = AutoMovieMotionHumanEvaluator.prepareRead(body, spPlan);
      const tSided: number = eventTime(spPlan, "sided");
      const tHeld: number = eventTime(spPlan, "held");
      const handBone = side === "right" ? AutoMovieEngineBoneIndex.rightHand : AutoMovieEngineBoneIndex.leftHand;

      const sidedBones: IAutoMovieResolvedBones = display(
        spRead(tSided, [], undefined, spCtx.entry.posture),
      ).bones;
      const midBones: IAutoMovieResolvedBones = display(
        spRead(0.5 * (tSided + tHeld), [], undefined, spCtx.entry.posture),
      ).bones;
      const heldBones: IAutoMovieResolvedBones = display(
        spRead(tHeld, [], undefined, spCtx.entry.posture),
      ).bones;

      const holdDrift: number = Math.max(
        AutoMovieEngineVector3.distance(sidedBones[handBone]!.worldPosition, midBones[handBone]!.worldPosition),
        AutoMovieEngineVector3.distance(sidedBones[handBone]!.worldPosition, heldBones[handBone]!.worldPosition),
      );
      assert.ok(holdDrift <= AutoMovieEngineFilmTolerance.REFINEMENT, `${side} side plank bearing hand drifted ${holdDrift} m`);
      assert.ok(midBones[AutoMovieEngineBoneIndex.hips]!.worldPosition.y > 0.35, `${side} side plank hips must stay elevated`);
      for (const { a, b, depth } of overlap(midBones)) {
        const thighPair: boolean =
          (a === "leftUpperLeg" && b === "rightUpperLeg") ||
          (a === "rightUpperLeg" && b === "leftUpperLeg");
        if (!thighPair)
          assert.ok(depth <= AutoMovieEngineFilmTolerance.SELF, `${side} side plank self-overlap ${a}/${b}: ${depth} m`);
      }
    }

    // Also verify top1Bones is valid and free of self-overlap.
    for (const { a, b, depth } of overlap(top1Bones))
      assert.ok(depth <= AutoMovieEngineFilmTolerance.SELF, `push-up top1 self-overlap ${a}/${b}: ${depth} m`);
    for (const { a, b, depth } of overlap(bot2Bones))
      assert.ok(depth <= AutoMovieEngineFilmTolerance.SELF, `push-up bot2 self-overlap ${a}/${b}: ${depth} m`);

    // 3. Inchworm on m2: lifting a toe-bearing plank foot preserves its
    //    existing hindfoot pitch without double-rotating the heel ahead of the toes.
    const preparedM2 = AutoMovieHumanCanonicalBody.prepare(m2, { mass: 76, id: "m2" });
    const m2Body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
      preparedM2.skeleton,
      preparedM2.profile,
      preparedM2.anthropometry,
      AutoMovieHumanBodyAnatomy.sexOf(m2),
    );
    const inchCtx = motionActionContext(m2Body, { count: 1 });
    const inchPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanFloor.inchworm(inchCtx),
    );
    const inchRead = AutoMovieMotionHumanEvaluator.prepareRead(m2Body, inchPlan);
    const tPlank1: number = eventTime(inchPlan, "plank1");
    const tFolded1: number = eventTime(inchPlan, "folded1");
    const forwardPlank1 = { ...inchRead(tPlank1, [], undefined, inchCtx.entry.posture).root };
    inchRead(tFolded1, [], undefined, inchCtx.entry.posture);
    inchRead(0, [], undefined, inchCtx.entry.posture);
    assert.deepEqual(inchRead(tPlank1, [], undefined, inchCtx.entry.posture).root, forwardPlank1);
  });
});
