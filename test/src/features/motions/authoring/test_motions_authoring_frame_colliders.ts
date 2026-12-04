import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import * as humanFrameScope from "../../../../../packages/motions/src/internal/reference-frames/humanFrameScope";
import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/compose/locomotion/prepareStandPosture";
import { prepareHumanColliderPlacement } from "../../../../../packages/motions/src/posture/internal/prepareHumanColliderPlacement";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { qclose } from "../../internal/qclose";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../internal/vclose";

/**
 * The frame scope places a performer's body colliders as closure solids where
 * its frame readers place the body: the acting performer on its posture so
 * far, another performer on their displayed pose a reaction delay earlier.
 *
 * Scenarios:
 *
 * 1. The acting performer's solids on a raised-arm posture so far are its
 *    placed collider shapes on that posture, each on its segment's frame,
 *    and leaving out the right hand and forearm drops exactly their shapes.
 * 2. A partner walking at 0.8 m/s, read at 1.0 s with a 0.2 s delay, is
 *    placed as their pose shows them at 0.8 s.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the acting performer's posture so far, the bones left out and the partner's delay.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the scope's colliders on stated postures and compares them with the body's own collider placement.
 * @evidence contracts/development/testing.md#independent-expectations The expected solids are the placement's shapes on its segment frames at the stated posture and the delayed second.
 */
export async function test_motions_authoring_frame_colliders(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const raised: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: { ...rest.joints, rightUpperArm: [70, 20, 0] },
  };
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = body.poseResolution.prepareBones(body.colliders.bones);
  const place = prepareHumanColliderPlacement(body);
  const solids = (
    posture: IAutoMovieMotionHumanPosture,
    without?: readonly AutoMovieHumanoidBone[],
  ): IAutoMovieCurlChainUntilContact.ICollider[] =>
    place(bones.map(display(posture)))
      .filter((part) => without?.includes(part.bone) !== true)
      .flatMap((part) => part.shapes.map((shape) => ({ shape, frame: part.pose })));
  const same = (
    a: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    b: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ): boolean =>
    a.length === b.length &&
    a.every(
      (c, i: number): boolean =>
        c.shape === b[i]!.shape &&
        vclose(c.frame.position, b[i]!.frame.position, 1e-12) &&
        qclose(c.frame.rotation, b[i]!.frame.rotation, 1e-12),
    );

  // 1. The acting performer.
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    { subject: "a", posture: rest },
  );
  const without: readonly AutoMovieHumanoidBone[] = [
    "rightHand",
    "rightLowerArm",
  ];
  const all = humanFrameScope.prepareColliders(context, {
    before: () => raised,
  })(0.5);
  const some = humanFrameScope.prepareColliders(context, {
    before: () => raised,
    without,
  })(0.5);
  TestValidator.predicate(
    "the acting performer's solids are its placed shapes on its posture so far",
    same(all, solids(raised)) &&
      same(some, solids(raised, without)) &&
      some.length < all.length,
  );

  // 2. A delayed partner.
  const walking = (seconds: number): IAutoMovieMotionHumanPosture => ({
    ...rest,
    root: { ...rest.root, x: rest.root.x + 1 + SPEED * seconds },
  });
  const shared: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    {
      subject: "a",
      posture: rest,
      partners: [
        {
          subject: "b",
          body,
          plan: { ...syntheticHumanPlan({ duration: 3 }), posture: walking },
        },
      ],
    },
  );
  TestValidator.predicate(
    "a partner is placed as their pose shows them a reaction earlier",
    same(
      humanFrameScope.prepareColliders(shared, { entity: "b", delay: 0.2 })(1),
      solids(walking(0.8)),
    ),
  );
}

/** The partner's walking speed along +X, metres per second. */
const SPEED: number = 0.8;
