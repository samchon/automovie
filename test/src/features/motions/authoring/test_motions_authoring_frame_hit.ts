import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { humanCollidersDistance } from "../../../../../packages/motions/src/posture/internal/humanCollidersDistance";

/**
 * The frame owner casts a ray onto a body's colliders and frames the hit: the
 * point on the skin, +Y its outward normal, +Z the ray's direction across
 * that normal.
 *
 * Scenarios, on a standing body facing +Z with the right forearm held across
 * the belly:
 *
 * 1. A ray from a metre ahead of the belly straight back meets the body
 *    within the cast's 1e-5 m of its colliders, its +Y facing back along the
 *    ray, its axes orthonormal.
 * 2. Over the same ray, the forearm stops it; limited to the trunk's links,
 *    it passes the forearm and meets the trunk behind it, farther along.
 * 3. A ray onto a partner's back meets the partner's body as it is displayed.
 * 4. A zero direction is refused on `direction` as `parameter`, and a ray
 *    aimed away from the body on `direction` as `reach`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the belly, the forearm in the way, the trunk-only ray, the partner's back and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner's hit on stated postures and checks it with the body's own signed distance.
 * @evidence contracts/development/testing.md#independent-expectations A hit lies on the colliders to the cast's tolerance and faces the ray's start; a ray limited to the trunk meets it behind a forearm that stops the unlimited ray.
 */
export async function test_motions_authoring_frame_hit(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const across: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: {
      ...rest.joints,
      rightUpperArm: [45, 0, -90],
      rightLowerArm: [90, 0, 0],
    },
  };
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {}, { subject: "a", posture: rest });
  const bones = (
    posture: IAutoMovieMotionHumanPosture,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
    poseBones(body, resolveHumanPosture(body, posture).pose);
  const posed = bones(across);
  const forearm: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      posed.get("rightLowerArm")!.worldPosition,
      posed.get("rightHand")!.worldPosition,
    ),
    0.5,
  );
  const from: IAutoMovieVector3 = { x: forearm.x, y: forearm.y, z: 1 };
  const back: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  const axis = (frame: IAutoMovieRigidTransform, v: IAutoMovieVector3) =>
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, v);
  const orthonormal = (frame: IAutoMovieRigidTransform): boolean => {
    const x = axis(frame, { x: 1, y: 0, z: 0 });
    const y = axis(frame, { x: 0, y: 1, z: 0 });
    const z = axis(frame, { x: 0, y: 0, z: 1 });
    return (
      Math.abs(AutoMovieEngineVector3.dot(x, y)) < 1e-9 &&
      Math.abs(AutoMovieEngineVector3.dot(y, z)) < 1e-9 &&
      Math.abs(AutoMovieEngineVector3.dot(z, x)) < 1e-9
    );
  };
  const onBody = (
    frame: IAutoMovieRigidTransform,
    posture: IAutoMovieMotionHumanPosture,
  ): boolean => {
    const d: number = humanCollidersDistance(
      body,
      bones(posture),
      frame.position,
    ).distance;
    return d >= -1e-12 && d <= 1e-5;
  };

  // 1. The belly, through the forearm in the way.
  const first: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.hit(
    context,
    {
      from,
      direction: back,
      seconds: 0.3,
      before: () => across,
    },
  );
  TestValidator.predicate(
    "the hit lies on the body and faces the ray's start",
    onBody(first, across) &&
      AutoMovieEngineVector3.dot(axis(first, { x: 0, y: 1, z: 0 }), back) < 0 &&
      orthonormal(first),
  );

  // 2. Limited to the trunk.
  const trunk: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.hit(
    context,
    {
      from,
      direction: back,
      links: ["hips", "spine", "chest", "upperChest"],
      seconds: 0.3,
      before: () => across,
    },
  );
  TestValidator.predicate(
    "limited to the trunk, the ray passes the forearm and meets the trunk behind it",
    trunk.position.z < first.position.z - 0.01 && orthonormal(trunk),
  );

  // 3. A partner's back.
  const partner: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 1.5 },
    0,
  );
  const shared: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(
      body,
      {},
      {
        subject: "a",
        posture: rest,
        partners: [
          {
            subject: "b",
            body,
            plan: syntheticHumanPlan({ duration: 2, posture: partner }),
          },
        ],
      },
    );
  const partnerChest: IAutoMovieVector3 =
    bones(partner).get("chest")!.worldPosition;
  const onBack: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.hit(
    shared,
    {
      entity: "b",
      from: { x: partnerChest.x, y: partnerChest.y, z: 0.5 },
      direction: { x: 0, y: 0, z: 1 },
      seconds: 0.3,
    },
  );
  TestValidator.predicate(
    "a partner's back is hit where the partner is displayed",
    onBody(onBack, partner) &&
      onBack.position.z < partnerChest.z &&
      AutoMovieEngineVector3.dot(axis(onBack, { x: 0, y: 1, z: 0 }), {
        x: 0,
        y: 0,
        z: 1,
      }) < 0,
  );

  // 4. Refusals.
  const refused = (
    kind: string,
    axisName: string,
    run: () => unknown,
  ): boolean => {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, run);
    return refusal?.kind === kind && refusal.axis === axisName;
  };
  TestValidator.predicate(
    "a zero direction and a ray aimed away are refused",
    refused("parameter", "direction", () =>
      AutoMovieMotionHumanFrame.hit(context, {
        from,
        direction: { x: 0, y: 0, z: 0 },
        seconds: 0.3,
      }),
    ) &&
      refused("reach", "direction", () =>
        AutoMovieMotionHumanFrame.hit(context, {
          from,
          direction: { x: 0, y: 0, z: 1 },
          seconds: 0.3,
        }),
      ),
  );
}
