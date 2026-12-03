import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultJointAxes,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../internal/qclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/**
 * Resolve a sparse bone demand at canonical slots through a prepared rig.
 *
 * Scenarios:
 *
 * 1. Request a head twice alongside a detached hand and a cyclic jaw. A hidden
 *    spine turns the head's offset, and the pose root translates the head.
 * 2. Read another pose and check that both reads own their transforms.
 * 3. Reverse invalid joints on pruned bones and observe the first refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the demand, hidden ancestor, pose root, fresh output and ordered refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads canonical slots from a literal rig through prepareResolvePoseMap.
 * @evidence contracts/development/testing.md#independent-expectations The last spine twist turns its child's +X offset into -Z. Each unusable basis fails at its own zero axis.
 */
export function test_engine_kinematics_resolve_pose_map(): void {
  const head: IAutoMovieBone = bone("head", "spine", 0.25, 0);
  const rig: IAutoMovieSkeleton = {
    id: "rig",
    bones: [
      head,
      bone("spine", "hips", 0, 0.5),
      bone("hips", null, 0, 1),
      {
        ...bone("leftFoot", "hips", 0, -1),
        axes: {
          ...AutoMovieEngineDefaultJointAxes,
          twist: { x: 0, y: 0, z: 0 },
        },
      },
      {
        ...bone("leftHand", "leftLowerArm", 0, 0),
        axes: {
          ...AutoMovieEngineDefaultJointAxes,
          flexion: { x: 0, y: 0, z: 0 },
        },
      },
      bone("jaw", "jaw", 0, 0),
    ],
  };
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    AutoMovieEngineKinematics.prepareResolvePoseMap(
      rig,
      undefined,
      undefined,
      undefined,
      ["head", "leftHand", "head", "jaw"],
    );
  const source: IAutoMoviePose = {
    skeleton: rig.id,
    root: restAt(3, 0),
    joints: [joint("spine", -90), joint("spine", 90)],
  };
  const first: IAutoMovieResolvedBones = resolve(source);
  TestValidator.equals("only the head slot is returned", Object.keys(first), [
    String(AutoMovieEngineBoneIndex.head),
  ]);
  const a: IAutoMovieResolvedBone = first[AutoMovieEngineBoneIndex.head]!;
  const second: IAutoMovieResolvedBones = resolve({
    ...source,
    root: null,
    joints: [],
  });
  const b: IAutoMovieResolvedBone = second[AutoMovieEngineBoneIndex.head]!;
  TestValidator.predicate(
    "the last spine joint rotates the head offset before root translation",
    vclose(a.worldPosition, { x: 3, y: 1.5, z: -0.25 }, 1e-12) &&
      qclose(
        a.worldRotation,
        { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        1e-12,
      ),
  );
  TestValidator.predicate(
    "successive reads own all head transforms",
    vclose(b.worldPosition, { x: 0.25, y: 1.5, z: 0 }, 1e-12) &&
      first !== second &&
      a !== b &&
      a.worldPosition !== b.worldPosition &&
      a.worldRotation !== b.worldRotation &&
      a.localRotation !== b.localRotation &&
      a.localRotation !== head.rest.rotation,
  );

  const foot: IAutoMovieJointPose = joint("leftFoot", 0);
  const hand: IAutoMovieJointPose = joint("leftHand", 0);
  TestValidator.predicate(
    "admission includes pruned and unreachable joints in authored order",
    throwsError(() => resolve({ ...source, joints: [foot, hand] }), "axes.twist") &&
      throwsError(
        () => resolve({ ...source, joints: [hand, foot] }),
        "axes.flexion",
      ),
  );
}

function joint(bone: AutoMovieHumanoidBone, twist: number): IAutoMovieJointPose {
  return { bone, flexion: null, abduction: null, twist };
}

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  x: number,
  y: number,
): IAutoMovieBone {
  return { bone: name, parent, rest: restAt(x, y), constraint: null };
}

function restAt(x: number, y: number): IAutoMovieTransform {
  return {
    translation: { x, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}
