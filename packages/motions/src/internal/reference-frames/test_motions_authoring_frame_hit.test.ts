import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import {
  prepareStandPosture,
} from "../locomotion/prepareStandPosture";
import { prepareHumanCollidersDistance } from "../collider-distance/prepareHumanCollidersDistance";
import { captureRefusal } from "../../../../../test/src/features/internal/captureRefusal";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { syntheticHumanPlan } from "../../../../../test/src/features/internal/synthetic/syntheticHumanPlan";

export async function test_motions_authoring_frame_hit(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const stand = prepareStandPosture(body);
  const rest: IAutoMovieMotionHumanPosture = stand({ x: 0, y: 0, z: 0 }, 0);
  const across: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: {
      ...rest.joints,
      rightUpperArm: [45, 0, -90],
      rightLowerArm: [90, 0, 0],
    },
  };
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {}, { subject: "a", posture: across });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const measure = prepareHumanCollidersDistance(body);
  const bones = (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieResolvedBones => body.poseResolution.resolveMap(
    display(posture),
  );
  const posed = bones(across);
  const forearm: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      posed[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
      posed[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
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
    const d: number = measure(bones(posture))(frame.position).distance;
    return d >= -1e-12 && d <= 1e-5;
  };

  // 1. The belly, through the forearm in the way.
  const hit = AutoMovieMotionHumanFrame.prepareHit(context, {});
  const first: IAutoMovieRigidTransform = hit({
    from,
    direction: back,
    time: 0.3,
  });
  assert.ok(
    onBody(first, across) &&
    AutoMovieEngineVector3.dot(axis(first, { x: 0, y: 1, z: 0 }), back) < 0 &&
    orthonormal(first),
    "the hit lies on the body and faces the ray's start",
  );

  // 2. Limited to the trunk.
  const trunk: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareHit(
    context,
    { links: ["hips", "spine", "chest", "upperChest"] },
  )({ from, direction: back, time: 0.3 });
  assert.ok(
    trunk.position.z < first.position.z - 0.01 && orthonormal(trunk),
    "limited to the trunk, the ray passes the forearm and meets the trunk behind it",
  );

  // 3. A partner's back.
  const partner: IAutoMovieMotionHumanPosture = stand(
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
    bones(partner)[AutoMovieEngineBoneIndex.chest]!.worldPosition;
  const onBack: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareHit(
    shared,
    { entity: "b" },
  )({
    from: { x: partnerChest.x, y: partnerChest.y, z: 0.5 },
    direction: { x: 0, y: 0, z: 1 },
    time: 0.3,
  });
  assert.ok(
    onBody(onBack, partner) &&
    onBack.position.z < partnerChest.z &&
    AutoMovieEngineVector3.dot(axis(onBack, { x: 0, y: 1, z: 0 }), {
        x: 0,
        y: 0,
        z: 1,
    }) < 0,
    "a partner's back is hit where the partner is displayed",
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
  assert.ok(
    refused("parameter", "direction", () => hit({
    from,
    direction: { x: 0, y: 0, z: 0 },
    time: 0.3,
})) &&
    refused("reach", "direction", () => hit({
        from,
        direction: { x: 0, y: 0, z: 1 },
        time: 0.3,
    })),
    "a zero direction and a ray aimed away are refused",
  );
}
