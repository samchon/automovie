import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { prepareReferenceBodyColliders } from "./prepareReferenceBodyColliders";
import {
  prepareStandPosture,
} from "../locomotion/prepareStandPosture";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { qclose } from "../../../../../test/src/features/internal/qclose";
import { syntheticHumanPlan } from "../../../../../test/src/features/internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../../../../test/src/features/internal/vclose";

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
  const all = prepareReferenceBodyColliders(context, {
    before: () => raised,
  })(0.5);
  const some = prepareReferenceBodyColliders(context, {
    before: () => raised,
    without,
  })(0.5);
  assert.ok(
    same(all, solids(raised)) &&
    same(some, solids(raised, without)) &&
    some.length < all.length,
    "the acting performer's solids are its placed shapes on its posture so far",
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
  assert.ok(
    same(
      prepareReferenceBodyColliders(shared, { entity: "b", delay: 0.2 })(1),
      solids(walking(0.8)),
    ),
    "a partner is placed as their pose shows them a reaction earlier",
  );
}

/** The partner's walking speed along +X, metres per second. */
const SPEED: number = 0.8;
