import { AutoMovieArchetypeWaterPoloBall } from "@automovie/archetypes";
import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { catchObject } from "../../../../../packages/motions/src/throwing/internal/catchObject";
import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/** When the ball meets the catching hand, seconds into the action. */
const CONTACT: number = 0.6;

/** The ball's velocity toward the catcher, who faces +Z: 5 m/s along -Z. */
const SPEED: IAutoMovieVector3 = { x: 0, y: 0, z: -5 };

/**
 * A one-hand catch carries the ball to the chest with the holding upper arm
 * clear of the trunk. Regression: the ball was carried to a fixed 0.15 arm
 * lengths off the sternum at the midline, so the hand holding it from behind
 * folded flat across the chest and the upper arm swung into the trunk (water
 * polo's facing receiver, its upper arm 44.6 mm into the spine on the carry).
 *
 * Scenarios:
 *
 * 1. A ball arrives along -Z before the catcher's right shoulder at chest
 *    height and is caught by the right hand alone.
 * 2. At the catch's held instant, with the ball carried to the chest, no
 *    collider of the right upper arm lies inside the spine's.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the one-hand catch, the carry to the chest and the arm it keeps clear.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the catch law with a given interception, resolves its held posture and reads the body's own colliders on those bones.
 * @evidence contracts/development/testing.md#independent-expectations The clearance is the engine's convex distance between the posed upper arm's and spine's colliders, not the law's carry place.
 */
export async function test_motions_throwing_catch_one_hand_carry(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const meet: IAutoMovieVector3 = {
    x: -body.measure.shoulderHalfWidth,
    y: body.measure.chestHeight,
    z: body.measure.forearm + body.measure.hand,
  };
  const ball = AutoMovieMotionHumanObject.prop(
    "ball",
    AutoMovieArchetypeWaterPoloBall.create({ circumference: 0.7, mass: 0.42 }, 3),
    { at: AutoMovieEngineVector3.subtract(meet, SPEED), yaw: 0 },
  );
  const params: IAutoMovieMotionHumanCatchObject.IParams = {
    partner: "pass",
    ball: "ball",
    hands: "one",
    hand: "right",
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams> =
    motionActionContext(body, params, { subject: "catcher", props: [ball] });
  const plan = catchObject.plan(context, {
    contact: CONTACT,
    speed: SPEED,
    before: (seconds: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        meet,
        AutoMovieEngineVector3.scale(SPEED, seconds - CONTACT),
      ),
  });

  const posture: IAutoMovieMotionHumanPosture = plan.posture(plan.duration);
  const parts: IAutoMovieMotionHumanColliders.IPlaced[] = HumanColliders.placed(
    body,
    poseBones(body, resolveHumanPosture(body, posture)),
  );
  const upper: IAutoMovieMotionHumanColliders.IPlaced | undefined = parts.find(
    (part: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
      part.bone === "rightUpperArm",
  );
  const spine: IAutoMovieMotionHumanColliders.IPlaced | undefined = parts.find(
    (part: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
      part.bone === "spine",
  );
  TestValidator.predicate(
    "the body carries an upper arm and a spine collider",
    upper !== undefined && spine !== undefined,
  );
  const clearance: number = Math.min(
    ...upper!.shapes.flatMap((a) =>
      spine!.shapes.map(
        (b) =>
          AutoMovieEnginePhysics.shapePairContact(upper!.pose, a, spine!.pose, b)
            .distance,
      ),
    ),
  );
  TestValidator.predicate(
    "the holding upper arm stays clear of the spine at the chest",
    clearance >= 0,
  );
}
