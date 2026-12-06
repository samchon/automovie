import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePlacePreparedBone } from "./preparePlacePreparedBone";
import { preparePlacePreparedBones } from "./preparePlacePreparedBones";

/** Bones whose chains share the trunk and the left arm. */
const BONES: readonly AutoMovieHumanoidBone[] = [
  "leftHand",
  "rightHand",
  "leftLowerArm",
  "leftFoot",
];

/** A posture that bends both arms and a leg, turned and lifted off the origin. */
function posture(root: IAutoMovieMotionHumanPosture["root"]): IAutoMovieMotionHumanPosture {
  return {
    root,
    yaw: 0.4,
    pitch: -0.1,
    roll: 0.05,
    joints: {
      spine: [0.2, 0.05, -0.1],
      leftUpperArm: [0.6, 0.3, 0.1],
      leftLowerArm: [1.1, 0, 0.2],
      rightUpperArm: [-0.3, 0.2, 0],
      leftUpperLeg: [0.5, 0, 0],
      leftLowerLeg: [-0.7, 0, 0],
    },
    limbs: {},
  };
}

/** The bones every chain of the requested bones passes through. */
function reached(
  body: IAutoMovieMotionHumanBody,
  bones: readonly AutoMovieHumanoidBone[],
): ReadonlySet<AutoMovieHumanoidBone> {
  const set: Set<AutoMovieHumanoidBone> = new Set();
  for (const bone of bones)
    for (
      let next: AutoMovieHumanoidBone | null = bone;
      next !== null;
      next = body.bones[AutoMovieEngineBoneIndex[next]]!.parent
    )
      set.add(next);
  return set;
}

/** The body with its joint turn counted per bone. */
function counted(body: IAutoMovieMotionHumanBody): {
  body: IAutoMovieMotionHumanBody;
  turns: Map<AutoMovieHumanoidBone, number>;
} {
  const turns: Map<AutoMovieHumanoidBone, number> = new Map();
  const rig: IAutoMovieMotionHumanBody["poseResolution"] = body.poseResolution;
  // The rig's own members stay inherited; only its joint turn is counted.
  const poseResolution: IAutoMovieMotionHumanBody["poseResolution"] =
    Object.create(rig);
  poseResolution.joint = (
    joint: Parameters<IAutoMovieMotionHumanBody["poseResolution"]["joint"]>[0],
  ): IAutoMovieQuaternion => {
    turns.set(joint.bone, (turns.get(joint.bone) ?? 0) + 1);
    return rig.joint(joint);
  };
  return { body: { ...body, poseResolution }, turns };
}

/** Whether two frames hold the same IEEE values, signed zeros included. */
function same(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): boolean {
  return (
    Object.is(a.position.x, b.position.x) &&
    Object.is(a.position.y, b.position.y) &&
    Object.is(a.position.z, b.position.z) &&
    Object.is(a.rotation.x, b.rotation.x) &&
    Object.is(a.rotation.y, b.rotation.y) &&
    Object.is(a.rotation.z, b.rotation.z) &&
    Object.is(a.rotation.w, b.rotation.w)
  );
}

describe("preparePlacePreparedBones", () => {
  test("turns each reached bone once per posture however many chains share it", () => {
    const base: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const { body, turns } = counted(base);
    const place = preparePlacePreparedBones(body, BONES);
    assert.equal(turns.size, 0, "preparation turns no joint");
    place(posture({ x: 0, y: 0.9, z: 0 }));
    const expected: ReadonlySet<AutoMovieHumanoidBone> = reached(base, BONES);
    assert.deepEqual(new Set(turns.keys()), expected);
    for (const [bone, count] of turns) assert.equal(count, 1, bone);
  });

  test("places every bone exactly as its own single-bone reader does", () => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("f-small");
    const at: IAutoMovieMotionHumanPosture = posture({ x: 0.3, y: 0.95, z: -1.2 });
    const frames: IAutoMovieRigidTransform[] = preparePlacePreparedBones(body, BONES)(at);
    assert.equal(frames.length, BONES.length);
    BONES.forEach((bone: AutoMovieHumanoidBone, index: number): void =>
      assert.ok(same(frames[index]!, preparePlacePreparedBone(body, bone)(at)), bone),
    );
  });

  test("moves every frame by the root and leaves its rotation", () => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const place = preparePlacePreparedBones(body, BONES);
    const origin: IAutoMovieRigidTransform[] = place(posture({ x: 0, y: 0, z: 0 }));
    const moved: IAutoMovieRigidTransform[] = place(posture({ x: 2, y: 0.5, z: -4 }));
    origin.forEach((frame: IAutoMovieRigidTransform, index: number): void => {
      const other: IAutoMovieRigidTransform = moved[index]!;
      assert.equal(other.position.x, frame.position.x + 2);
      assert.equal(other.position.y, frame.position.y + 0.5);
      assert.equal(other.position.z, frame.position.z - 4);
      assert.deepEqual(other.rotation, frame.rotation);
    });
  });
});
