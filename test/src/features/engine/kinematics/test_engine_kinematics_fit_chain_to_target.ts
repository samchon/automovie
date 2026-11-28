import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAxisFrame,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/** How near a fitted hand's rotation lies to its demand, degrees. */
const TURN: number = 1e-3;

/** How near a mirrored fit's clinical angles lie to the original's, degrees. */
const MIRROR: number = 1e-5;

/** The right arm's bones and their left twins. */
const TWINS: Readonly<
  Partial<Record<AutoMovieHumanoidBone, AutoMovieHumanoidBone>>
> = {
  rightUpperArm: "leftUpperArm",
  rightLowerArm: "leftLowerArm",
  rightHand: "leftHand",
};

/**
 * `fitChainToTarget` fits a two-bone chain to a target point and, given one, an
 * effector rotation: the wrist takes the demand, the forearm's twist supplying
 * only the part of it about the forearm's axis (`solveDistalTwist`), and the
 * fit is left-right symmetric, a mirrored target and demand giving the mirrored
 * clinical angles.
 *
 * The body is built whole (`humanFixtureBody`): the fit reads its skeleton,
 * topology, joint axes and rest frames. The right arm reaches a point ahead of
 * its shoulder, the wrist flexed −20 and abducted −10 degrees.
 *
 * Scenarios, demands turning the fitted hand 12 degrees about the forearm's
 * axis, across it and between:
 *
 * 1. The hand reaches each demand within a thousandth of a degree.
 * 2. The forearm's twist changes by no more than the demand's 12 degrees, and by
 *    exactly that about its own axis.
 * 3. The left arm fitted to the mirrored target and the reflected demand takes the
 *    right arm's clinical angles.
 * 4. With the right wrist's twist zero moved 15 degrees by its rest frame, the
 *    hand still reaches a demand turned 12 degrees about the forearm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers wrist rotation demands, the distal twist share, mirror symmetry and a changed wrist rest frame.
 * @evidence contracts/development/testing.md#behavioral-verification Calls fitChainToTarget on a resolved stock arm with world targets and three demand axes, then resolves returned poses for orientation comparisons.
 * @evidence contracts/development/testing.md#independent-expectations The demand is turned 12 degrees about known axes. Only the parallel component consumes full forearm twist. Mirroring the geometry and demand fixes the corresponding clinical angles, and a rest-frame offset must preserve the imposed world demand.
 */
export async function test_engine_kinematics_fit_chain_to_target(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  function frames(
    pose: IAutoMoviePose,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return new Map(
      AutoMovieEngineKinematics.resolvePose(
        pose,
        body.skeleton,
        AutoMovieEngineHumanoidJointAxes,
        AutoMovieEngineHumanoidRestFrame,
      ).map(
        (
          b: IAutoMovieResolvedBone,
        ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [b.bone, b],
      ),
    );
  }
  function fit(
    side: AutoMovieHumanSide,
    pose: IAutoMoviePose,
    target: IAutoMovieVector3,
    rotation?: IAutoMovieQuaternion,
  ): IAutoMoviePose {
    return AutoMovieEngineMotionKinematics.fitChainToTarget({
      skeleton: body.skeleton,
      pose,
      target,
      chain: {
        upper: `${side}UpperArm`,
        lower: `${side}LowerArm`,
        effector: `${side}Hand`,
      },
      effectorRotation: rotation,
      topology: body.topology,
      jointAxes: AutoMovieEngineHumanoidJointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    });
  }
  function mirror(pose: IAutoMoviePose): IAutoMoviePose {
    return {
      ...pose,
      joints: pose.joints.map(
        (j: IAutoMovieJointPose): IAutoMovieJointPose => ({
          ...j,
          bone: TWINS[j.bone] ?? j.bone,
        }),
      ),
    };
  }
  function reflect(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return {
      x: q.x,
      y: -q.y,
      z: -q.z,
      w: q.w,
    };
  }
  function twist(pose: IAutoMoviePose): number {
    return (
      pose.joints.find(
        (j: IAutoMovieJointPose): boolean => j.bone === "rightLowerArm",
      )?.twist ?? 0
    );
  }

  const shoulder: IAutoMovieVector3 =
    frames(rest).get("rightUpperArm")!.worldPosition;
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.add(shoulder, {
    x: -0.1,
    y: -0.15,
    z: 0.35,
  });
  const entry: IAutoMoviePose = fit(
    "right",
    {
      ...rest,
      joints: [{ bone: "rightHand", flexion: -20, abduction: -10, twist: 0 }],
    },
    reach,
  );
  const before: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    frames(entry);
  const hand: IAutoMovieQuaternion = before.get("rightHand")!.worldRotation;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      before.get("rightLowerArm")!.worldRotation,
      AutoMovieEngineHumanoidJointAxes.rightLowerArm!.twist,
    ),
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(axis, { x: 0, y: 1, z: 0 }),
  );
  const demands: readonly (readonly [IAutoMovieVector3, number])[] = [
    [axis, -12],
    [across, 12],
    [
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(axis, across),
      ),
      12,
    ],
  ];

  TestValidator.predicate(
    "the wrist takes each demand, the twist its share, the fit mirrored",
    demands.every(
      ([direction, degrees]: readonly [IAutoMovieVector3, number]): boolean => {
        const demand: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.fromAxisAngle(direction, degrees),
              hand,
            ),
          );
        const solved: IAutoMoviePose = fit("right", entry, reach, demand);
        const moved: number = Math.abs(twist(solved) - twist(entry));
        const left: IAutoMoviePose = fit(
          "left",
          mirror(entry),
          { ...reach, x: -reach.x },
          reflect(demand),
        );
        const expected: IAutoMoviePose = mirror(solved);
        function angle(
          pose: IAutoMoviePose,
          bone: AutoMovieHumanoidBone,
          key: "flexion" | "abduction" | "twist",
        ): number {
          return (
            pose.joints.find(
              (j: IAutoMovieJointPose): boolean => j.bone === bone,
            )?.[key] ?? 0
          );
        }
        return (
          (AutoMovieEngineQuaternion.angle(
            frames(solved).get("rightHand")!.worldRotation,
            demand,
          ) *
            180) /
            Math.PI <=
            TURN &&
          moved <= Math.abs(degrees) + TURN &&
          (direction !== axis || nclose(moved, Math.abs(degrees), TURN)) &&
          (
            [
              "leftUpperArm",
              "leftLowerArm",
              "leftHand",
            ] satisfies AutoMovieHumanoidBone[]
          ).every((bone: AutoMovieHumanoidBone): boolean =>
            (
              ["flexion", "abduction", "twist"] satisfies (
                | "flexion"
                | "abduction"
                | "twist"
              )[]
            ).every((key: "flexion" | "abduction" | "twist"): boolean =>
              nclose(
                angle(left, bone, key),
                angle(expected, bone, key),
                MIRROR,
              ),
            ),
          )
        );
      },
    ),
  );

  // 4. A wrist whose rest frame moves its twist's clinical zero off the rig's
  // still takes the demand: the zero's sine enters the twist equation.
  const offset = {
    ...AutoMovieEngineHumanoidRestFrame,
    rightHand: {
      ...AutoMovieEngineHumanoidRestFrame.rightHand,
      twist: { sign: 1, neutral: 15 } satisfies IAutoMovieAxisFrame,
    },
  };
  function located(
    pose: IAutoMoviePose,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return new Map(
      AutoMovieEngineKinematics.resolvePose(
        pose,
        body.skeleton,
        AutoMovieEngineHumanoidJointAxes,
        offset,
      ).map(
        (
          b: IAutoMovieResolvedBone,
        ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [b.bone, b],
      ),
    );
  }
  function fitOffset(
    pose: IAutoMoviePose,
    rotation?: IAutoMovieQuaternion,
  ): IAutoMoviePose {
    return AutoMovieEngineMotionKinematics.fitChainToTarget({
      skeleton: body.skeleton,
      pose,
      target: reach,
      chain: {
        upper: "rightUpperArm",
        lower: "rightLowerArm",
        effector: "rightHand",
      },
      effectorRotation: rotation,
      topology: body.topology,
      jointAxes: AutoMovieEngineHumanoidJointAxes,
      restFrames: offset,
    });
  }
  const seated: IAutoMoviePose = fitOffset({
    ...rest,
    joints: [{ bone: "rightHand", flexion: -20, abduction: -10, twist: 0 }],
  });
  const held: IAutoMovieQuaternion =
    located(seated).get("rightHand")!.worldRotation;
  const asked: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.fromAxisAngle(axis, -12),
      held,
    ),
  );
  TestValidator.predicate(
    "an offset wrist zero still takes the demand",
    (AutoMovieEngineQuaternion.angle(
      located(fitOffset(seated, asked)).get("rightHand")!.worldRotation,
      asked,
    ) *
      180) /
      Math.PI <=
      TURN,
  );
}
