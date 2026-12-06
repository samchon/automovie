import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISeatedAnkleCrossLegPose } from "./ISeatedAnkleCrossLegPose";
import { prepareSeatedAnkleCrossFrames } from "./prepareSeatedAnkleCrossFrames";

for (const side of ["left", "right"] as const)
  test(`binds the fixed entry once and preserves ${side} probe frames`, () => {
    const sign: number = side === "left" ? 1 : -1;
    const upper = `${side}UpperLeg` as const;
    const lower = `${side}LowerLeg` as const;
    const foot = `${side}Foot` as const;
    const toes = `${side}Toes` as const;
    const skeleton: IAutoMovieSkeleton = {
      id: "seated-probe",
      bones: [
        link("hips", null, transform(0, 2, 0)),
        link(upper, "hips", transform(sign, 0, 0)),
        link(lower, upper, transform(0, -1, 0)),
        link(foot, lower, transform(0, -1, 0)),
        ...(side === "left" ? [link(toes, foot, transform(0, 0, 1))] : []),
      ],
    };
    let fixedReads: number = 0;
    const fixed: IAutoMovieJointPose = {
      ...joint("hips", 0),
      get flexion(): number {
        ++fixedReads;
        return -0;
      },
    };
    // Earlier duplicates remain in the source, with different values.
    const prefix: IAutoMovieJointPose[] = [joint(upper, 42), fixed, joint(lower, -16)];
    function pose(leg: ISeatedAnkleCrossLegPose): IAutoMoviePose {
      return {
        skeleton: skeleton.id,
        root: transform(5, 1, -4),
        joints: side === "left"
          ? [...prefix, leg.hip, leg.knee]
          : [...prefix, leg.knee, leg.hip],
      };
    }

    const rig = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(skeleton);
    const moving: readonly AutoMovieHumanoidBone[] = [upper, lower, foot, toes];
    const demand = rig.prepareBones(moving);
    const probes: readonly ISeatedAnkleCrossLegPose[] = [
      { hip: joint(upper, -0), knee: joint(lower, 0) },
      { hip: joint(upper, 24 * sign), knee: joint(lower, -40) },
      { hip: joint(upper, -19 * sign), knee: joint(lower, -72) },
    ];
    const order = [0, 2, 1, 0, 1, 2] as const;
    const expected: IAutoMovieResolvedBones[] = order.map((index) =>
      demand.map(pose(probes[index]!)),
    );
    assert.equal(fixedReads, order.length);
    assert.deepEqual(expected[0]![AutoMovieEngineBoneIndex[foot]]!.worldPosition, {
      x: 5 + sign,
      y: 1,
      z: -4,
    });

    fixedReads = 0;
    const source: IAutoMoviePose = pose(probes[0]!);
    const read = prepareSeatedAnkleCrossFrames(rig, source, moving, upper, lower);
    const preparedReads: number = fixedReads;
    assert.deepEqual(order.map((index) => read(probes[index]!)), expected);
    assert.equal(fixedReads, 1);
    assert.equal(preparedReads, 1);

    const hipError: Error = new Error("hip coordinate refused");
    const kneeError: Error = new Error("knee coordinate refused");
    assert.throws(
      () => read({
        hip: refused(upper, hipError),
        knee: refused(lower, kneeError),
      }),
      (error: unknown): boolean => error === (side === "left" ? hipError : kneeError),
    );
    source.root!.translation.x = 100;
    assert.deepEqual(read(probes[0]!), expected[0]);
    assert.equal(fixedReads, 1);
  });

function transform(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function link(
  bone: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  rest: IAutoMovieTransform,
): IAutoMovieBone {
  return { bone, parent, rest, constraint: null };
}

function joint(bone: AutoMovieHumanoidBone, flexion: number): IAutoMovieJointPose {
  return { bone, flexion, abduction: null, twist: null };
}

function refused(bone: AutoMovieHumanoidBone, error: Error): IAutoMovieJointPose {
  return {
    ...joint(bone, 0),
    get flexion(): number {
      throw error;
    },
  };
}
