import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import {
  prepareStandPosture,
} from "../locomotion/prepareStandPosture";
import { prepareHumanCollidersDistance } from "../collider-distance/prepareHumanCollidersDistance";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { syntheticHumanPlan } from "../../../../../test/src/features/internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../../../../test/src/features/internal/vclose";

export async function test_motions_authoring_frame_segment(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stand = prepareStandPosture(body);
  const rest: IAutoMovieMotionHumanPosture = stand({ x: 0, y: 0, z: 0 }, 0);
  const raised: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: {
      ...rest.joints,
      leftUpperArm: [60, 30, 0],
      leftLowerArm: [45, 0, 0],
    },
  };
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {}, { subject: "a", posture: raised });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(raised),
  );
  const distance = prepareHumanCollidersDistance(body);
  function distanceOn(bone: IAutoMovieResolvedBone, point: IAutoMovieVector3): number {
    const selected: (IAutoMovieResolvedBone | undefined)[] = [];
    selected[AutoMovieEngineBoneIndex[bone.bone]] = bone;
    return distance(selected)(point).distance;
  }
  const read = (
    link: AutoMovieHumanoidBone,
    share: number,
    face?: "front" | "back" | "left" | "right",
  ): IAutoMovieRigidTransform =>
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target: {
        type: "segment",
        link,
        share,
        ...(face === undefined ? {} : { face }),
      },
    })(0.2);
  const same = (a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform) =>
    vclose(a.position, b.position, 1e-12) &&
    Math.abs(
      a.rotation.x * b.rotation.x +
        a.rotation.y * b.rotation.y +
        a.rotation.z * b.rotation.z +
        a.rotation.w * b.rotation.w,
    ) >
      1 - 1e-12;

  // 1. The axis.
  const upper: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex.leftUpperArm]!;
  const fore: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex.leftLowerArm]!;
  const at = (share: number): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.add(
      upper.worldPosition,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(
          fore.worldPosition,
          upper.worldPosition,
        ),
        share,
      ),
    ),
    rotation: upper.worldRotation,
  });
  assert.ok(
    [0, 0.4, 1].every((share: number): boolean => same(read("leftUpperArm", share), at(share))),
    "the axis runs from the joint to the child's joint in the link's rotation",
  );

  // 2. The thigh's front.
  const thigh: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const knee: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex.leftLowerLeg]!;
  const front: IAutoMovieRigidTransform = read("leftUpperLeg", 0.5, "front");
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(thigh.worldPosition, knee.worldPosition),
    0.5,
  );
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    thigh.worldRotation,
    { x: 0, y: 0, z: 1 },
  );
  const y: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    front.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const z: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    front.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const surface: number = distanceOn(thigh, front.position);
  assert.ok(
    surface >= -1e-12 &&
    surface <= 1e-5 &&
    AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(front.position, middle), ahead) > 0.03 &&
    AutoMovieEngineVector3.dot(y, ahead) > 0.5 &&
    Math.abs(AutoMovieEngineVector3.dot(y, z)) < 1e-9 &&
    AutoMovieEngineVector3.dot(z, AutoMovieEngineVector3.subtract(knee.worldPosition, thigh.worldPosition)) > 0,
    "the front face lies on the thigh's colliders ahead of its axis",
  );

  // 3. A terminal link's tip.
  const terminal: IAutoMovieBone = body.skeleton.bones.find(
    ({ bone }: IAutoMovieBone): boolean =>
      body.colliders.bones.includes(bone) &&
      !body.skeleton.bones.some((child: IAutoMovieBone): boolean => child.parent === bone),
  )!;
  const end: IAutoMovieRigidTransform = read(terminal.bone, 1);
  const own: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[terminal.bone]]!;
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    own.worldRotation,
    AutoMovieEngineVector3.normalize(terminal.rest.translation),
  );
  const tipDistance: number = distanceOn(own, end.position);
  assert.ok(
    tipDistance >= -1e-12 &&
    tipDistance <= 1e-5 &&
    AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(end.position, own.worldPosition), along) > 0,
    `the terminal ${terminal.bone}'s tip lies on its colliders beyond its joint`,
  );

  // 4. A partner's segment.
  const partner: IAutoMovieMotionHumanPosture = stand(
    { x: 1, y: 0, z: 0.5 },
    -90,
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
  const theirs: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(partner),
  );
  const elbow: IAutoMovieResolvedBone = theirs[AutoMovieEngineBoneIndex.rightLowerArm]!;
  const wrist: IAutoMovieResolvedBone = theirs[AutoMovieEngineBoneIndex.rightHand]!;
  assert.ok(
    vclose(AutoMovieMotionHumanFrame.prepareAt(shared, {
    target: {
        type: "segment",
        entity: "b",
        link: "rightLowerArm",
        share: 0.5,
    },
})(0.2).position, AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(elbow.worldPosition, wrist.worldPosition), 0.5), 1e-9),
    "a partner's segment is read on the partner's pose",
  );
}
