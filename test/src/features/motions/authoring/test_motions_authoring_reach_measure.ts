import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { HumanTrunkPose } from "../../../../../packages/motions/src/compose/internal/HumanTrunkPose";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A target's distance from a limb's reach, before any posing.
 *
 * On a trained m-average performer standing facing +Z, with the right
 * shoulder's place read by forward kinematics of the entry pose:
 *
 * 1. A target 0.3 m straight ahead of the shoulder reads that distance; the
 *    reach is the arm with its elbow flexed 30 degrees (the default margin)
 *    plus the palm's distance from the wrist; the slack is their difference,
 *    positive, and neither a lean nor a step is needed.
 * 2. The travel is the palm's straight-line distance from where the entry
 *    pose holds it to the target.
 * 3. A margin of 0.9 of the arm makes the reach 0.9 arm's lengths plus the
 *    palm's distance.
 * 4. A target 1.15 reaches ahead is beyond reach: the lean is the least that
 *    brings it back within reach (the tipped shoulder lies the reach from
 *    it), at most the default 45 degrees, and the step is 0.
 * 5. A target three reaches ahead needs more than the lean: the lean is 45
 *    degrees and the step is what is left beyond reach there.
 * 6. A glove worn on the right hand with its origin at the wrist adds no
 *    extent to the reach, and its travel runs from the wrist.
 * 7. A leg leans nothing: its step is the whole shortfall.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the distance, the reach, the margin, the travel, the lean, the step and the leg.
 * @evidence contracts/development/testing.md#behavioral-verification Measures world targets placed off the shoulder and the hip through the owner.
 * @evidence contracts/development/testing.md#independent-expectations The reach is the law of cosines by hand, and the lean is checked by the tipped shoulder's own forward kinematics.
 */
export async function test_motions_authoring_reach_measure(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const bones = poseBones(body, context.entry.pose);
  const shoulder: IAutoMovieVector3 = bones.get("rightUpperArm")!.worldPosition;
  const upper: number = body.measure.upperArm;
  const fore: number = body.measure.forearm;
  const palm: number = AutoMovieEngineVector3.length(
    HumanHand.offset(body, "right", "palm", "relaxed").point,
  );
  const bent: number = Math.sqrt(
    upper * upper + fore * fore + 2 * upper * fore * Math.cos(Math.PI / 6),
  );
  function world(point: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: {
        position: point,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    };
  }
  function ahead(distance: number): IAutoMovieVector3 {
    return { x: shoulder.x, y: shoulder.y, z: shoulder.z + distance };
  }

  const near: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.measure(context, {
      limb: "rightArm",
      side: "right",
      target: world(ahead(0.3)),
      seconds: 0,
    });
  TestValidator.predicate(
    "a near target reads its distance, the bent arm's reach and no recourse",
    nclose(near.distance, 0.3) &&
      nclose(near.reach, bent + palm) &&
      nclose(near.slack, bent + palm - 0.3) &&
      near.lean === 0 &&
      near.step === 0,
  );
  const held: IAutoMovieVector3 = HumanHand.frame(
    body,
    bones,
    "right",
    "palm",
    "relaxed",
  ).point;
  TestValidator.predicate(
    "the travel is the palm's distance from its entry place",
    nclose(
      near.travel,
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(ahead(0.3), held),
      ),
    ),
  );
  const shared: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.measure(context, {
      limb: "rightArm",
      side: "right",
      target: world(ahead(0.3)),
      seconds: 0,
      margin: { type: "share", share: 0.9 },
    });
  TestValidator.predicate(
    "a share margin reaches that share of the arm",
    nclose(shared.reach, 0.9 * (upper + fore) + palm),
  );

  const reach: number = bent + palm;
  const leaning: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.measure(context, {
      limb: "rightArm",
      side: "right",
      target: world(ahead(1.15 * reach)),
      seconds: 0,
    });
  const tipped = poseBones(
    body,
    resolveHumanPosture(
      body,
      HumanTrunkPose.tip(body, context.entry.posture, leaning.lean, 0),
    ).pose,
    undefined,
    new Set<AutoMovieHumanoidBone>(["rightUpperArm"]),
  ).get("rightUpperArm")!.worldPosition;
  TestValidator.predicate(
    "a lean closes a target just beyond reach, with no step",
    leaning.slack < 0 &&
      leaning.lean > 0 &&
      leaning.lean <= 45 &&
      leaning.step === 0 &&
      Math.abs(
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(ahead(1.15 * reach), tipped),
        ) - reach,
      ) < 0.005,
  );
  const stepping: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.measure(context, {
      limb: "rightArm",
      side: "right",
      target: world(ahead(3 * reach)),
      seconds: 0,
    });
  TestValidator.predicate(
    "a far target leans the limit and steps the rest",
    stepping.lean === 45 && stepping.step > 0 && stepping.step < -stepping.slack,
  );

  const wrist = bones.get("rightHand")!;
  const gloved: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [
        {
          subject: "glove",
          frame: { position: wrist.worldPosition, rotation: wrist.worldRotation },
          points: {},
          worn: {
            subject: "a",
            bone: "rightHand",
            offset: {
              position: { x: 0, y: 0, z: 0 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          },
        },
      ],
    },
  );
  const worn: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.measure(gloved, {
      limb: "rightArm",
      side: "right",
      target: world(ahead(0.3)),
      seconds: 0,
      effector: { type: "worn", prop: "glove" },
    });
  TestValidator.predicate(
    "a worn point at the wrist travels from the wrist and adds no extent",
    nclose(worn.reach, bent) &&
      nclose(
        worn.travel,
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(ahead(0.3), wrist.worldPosition),
        ),
      ),
  );

  const hip: IAutoMovieVector3 = bones.get("rightUpperLeg")!.worldPosition;
  const leg: IAutoMovieMotionHumanReach.IMeasured =
    AutoMovieMotionHumanReach.measure(context, {
      limb: "rightLeg",
      side: "right",
      target: world({ x: hip.x, y: hip.y, z: hip.z + 3 }),
      seconds: 0,
    });
  TestValidator.predicate(
    "a leg leans nothing and steps the whole shortfall",
    leg.slack < 0 && leg.lean === 0 && nclose(leg.step, -leg.slack),
  );
}
