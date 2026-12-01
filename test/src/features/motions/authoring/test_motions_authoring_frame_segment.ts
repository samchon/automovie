import {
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
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../internal/vclose";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { humanCollidersDistance } from "../../../../../packages/motions/src/posture/internal/humanCollidersDistance";

/**
 * The frame owner reads a point along a link of a body, on its axis or on its
 * colliders' surface on one face, for the acting performer and a partner.
 *
 * Scenarios, on a standing body with the left arm raised:
 *
 * 1. On the left upper arm's axis, share 0 is its joint, share 1 the
 *    forearm's joint and share 0.4 the point between them, each in the upper
 *    arm's own rotation.
 * 2. On the left thigh's front at half its length, the origin lies on the
 *    thigh's own colliders, outside by at most the cast's 1e-5 m and inside by
 *    no more than rounding (1e-12 m), ahead of the axis along the
 *    thigh's +Z, its +Y the outward normal, its +Z square to it along the
 *    thigh from hip to knee.
 * 3. A terminal link's tip, share 1, lies on that link's colliders, beyond its
 *    joint along its rest direction.
 * 4. A partner's segment is read on the partner's pose.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the axis shares, the face, the terminal tip and the partner.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner on segment targets and checks them against the posed bones and the colliders.
 * @evidence contracts/development/testing.md#independent-expectations Axis points are the posed joints interpolated by the share; a face point is checked by the body's own signed distance and the frame's axes by orthogonality.
 */
export async function test_motions_authoring_frame_segment(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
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
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, raised).pose,
  );
  const read = (
    link: AutoMovieHumanoidBone,
    share: number,
    face?: "front" | "back" | "left" | "right",
  ): IAutoMovieRigidTransform =>
    AutoMovieMotionHumanFrame.at(context, {
      target: {
        type: "segment",
        link,
        share,
        ...(face === undefined ? {} : { face }),
      },
      seconds: 0.2,
      before: () => raised,
    });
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
  const upper: IAutoMovieResolvedBone = bones.get("leftUpperArm")!;
  const fore: IAutoMovieResolvedBone = bones.get("leftLowerArm")!;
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
  TestValidator.predicate(
    "the axis runs from the joint to the child's joint in the link's rotation",
    [0, 0.4, 1].every((share: number): boolean =>
      same(read("leftUpperArm", share), at(share)),
    ),
  );

  // 2. The thigh's front.
  const thigh: IAutoMovieResolvedBone = bones.get("leftUpperLeg")!;
  const knee: IAutoMovieResolvedBone = bones.get("leftLowerLeg")!;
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
  const surface: number = humanCollidersDistance(
    body,
    new Map([["leftUpperLeg", thigh]]),
    front.position,
  ).distance;
  TestValidator.predicate(
    "the front face lies on the thigh's colliders ahead of its axis",
    surface >= -1e-12 &&
      surface <= 1e-5 &&
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(front.position, middle),
        ahead,
      ) > 0.03 &&
      AutoMovieEngineVector3.dot(y, ahead) > 0.5 &&
      Math.abs(AutoMovieEngineVector3.dot(y, z)) < 1e-9 &&
      AutoMovieEngineVector3.dot(
        z,
        AutoMovieEngineVector3.subtract(
          knee.worldPosition,
          thigh.worldPosition,
        ),
      ) > 0,
  );

  // 3. A terminal link's tip.
  const terminal: AutoMovieHumanoidBone = [...body.bones.keys()].find(
    (name: AutoMovieHumanoidBone): boolean =>
      body.colliders.bones.has(name) &&
      ![...body.bones.values()].some(
        (bone: IAutoMovieBone): boolean => bone.parent === name,
      ),
  )!;
  const end: IAutoMovieRigidTransform = read(terminal, 1);
  const own: IAutoMovieResolvedBone = bones.get(terminal)!;
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    own.worldRotation,
    AutoMovieEngineVector3.normalize(
      body.bones.get(terminal)!.rest.translation,
    ),
  );
  const tipDistance: number = humanCollidersDistance(
    body,
    new Map([[terminal, own]]),
    end.position,
  ).distance;
  TestValidator.predicate(
    `the terminal ${terminal}'s tip lies on its colliders beyond its joint`,
    tipDistance >= -1e-12 &&
      tipDistance <= 1e-5 &&
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(end.position, own.worldPosition),
        along,
      ) > 0,
  );

  // 4. A partner's segment.
  const partner: IAutoMovieMotionHumanPosture = standPosture(
    body,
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
  const theirs: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, partner).pose,
  );
  const elbow: IAutoMovieResolvedBone = theirs.get("rightLowerArm")!;
  const wrist: IAutoMovieResolvedBone = theirs.get("rightHand")!;
  TestValidator.predicate(
    "a partner's segment is read on the partner's pose",
    vclose(
      AutoMovieMotionHumanFrame.at(shared, {
        target: {
          type: "segment",
          entity: "b",
          link: "rightLowerArm",
          share: 0.5,
        },
        seconds: 0.2,
      }).position,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(elbow.worldPosition, wrist.worldPosition),
        0.5,
      ),
      1e-9,
    ),
  );
}
