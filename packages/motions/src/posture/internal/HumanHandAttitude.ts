import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSwingTwistRange,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieJointRotationFrame,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * An arm's three bones.
 */
interface IArmBones {
  upper: AutoMovieHumanoidBone;
  lower: AutoMovieHumanoidBone;
  hand: AutoMovieHumanoidBone;
}

const LEFT: IArmBones = {
  upper: "leftUpperArm",
  lower: "leftLowerArm",
  hand: "leftHand",
};

const RIGHT: IArmBones = {
  upper: "rightUpperArm",
  lower: "rightLowerArm",
  hand: "rightHand",
};

/*
 * A pose's records at their bones' indices, each bone's first record, which a
 * pose lists sparsely and in the order its fits left them.
 */
function placeJoints(
  pose: IAutoMoviePose,
): (IAutoMovieJointPose | undefined)[] {
  const placed: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of pose.joints) {
    const at: number = AutoMovieEngineBoneIndex[joint.bone];
    if (placed[at] === undefined) placed[at] = joint;
  }
  return placed;
}

/*
 * A joint's clinical triple as a pose records it.
 */
function triple(
  joint: IAutoMovieJointPose | undefined,
): [number, number, number] {
  return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
}

/*
 * A hand held at a world attitude on the arm as it stands: what a carried or
 * lifted object's attitude asks of the hand.
 *
 * The upper arm stays as the posture places it. The wrist takes the asked
 * rotation first: its local turn is the forearm's world rotation and the hand's
 * rest undone from it, read back as clinical angles on the chart inside the
 * wrist's range and clamped to it (the engine's decomposition and clamp, the
 * last step of every limb fit). The wrist has no turn about the forearm's
 * length, so what the clamp leaves of that turn, the twist of the residual
 * about the forearm's axis (a swing-twist split), is added to the forearm's own
 * twist, clamped to its range, and the wrist is solved again on the turned
 * forearm. The forearm moves only by that residual, from its current twist: the
 * engine's distal-twist split hands the forearm a share of the whole rotation
 * from its rest instead, and a 14-degree swing asked of a carried glass turned
 * the forearm from -29 to its +90 end.
 */
export namespace HumanHandAttitude {
  /*
   * The posture with the arm written as joints, the hand turned to a world
   * rotation where the arm stands: the wrist first, the forearm's twist by what
   * the wrist cannot turn about the forearm's length. The body's rig and
   * canonical mappings remain unchanged during this synchronous solve; a later
   * call prepares their current values anew.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter preserveForearm: Keep a planned forearm's admitted twist. The
   * wrist may still take the part of the requested turn within its own range.
   * Returns: The reader, at the posture, its arm placed by its joints or its
   * goal, and the hand's world rotation asked, of the posture with that arm's
   * joints set and its goal removed.
   */
  export function prepareHeld(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    preserveForearm: boolean = false,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieMotionHumanPosture {
    const left: boolean = side === "left";
    const { upper, lower, hand }: IArmBones = left ? LEFT : RIGHT;
    const requested: readonly AutoMovieHumanoidBone[] = [upper, lower, hand];
    const upperAt: number = AutoMovieEngineBoneIndex[upper];
    const lowerAt: number = AutoMovieEngineBoneIndex[lower];
    const handAt: number = AutoMovieEngineBoneIndex[hand];
    const readWrist: ReturnType<typeof prepareWrist> = prepareWrist(body, hand);
    const clampForearm: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
      AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        lower,
        body.skeleton,
      );
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const resolveArm: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body, requested);
    const armBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      requested,
    );
    function bones(at: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones {
      return armBones(resolveArm(at).pose);
    }
    return (
      posture: IAutoMovieMotionHumanPosture,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieMotionHumanPosture => {
      const pose: IAutoMoviePose = resolve(posture).pose;
      const placed: (IAutoMovieJointPose | undefined)[] = placeJoints(pose);
      const { leftArm, ...besideLeft }: IAutoMovieMotionHumanPosture["limbs"] =
      posture.limbs;
      const { rightArm, ...besideRight }: IAutoMovieMotionHumanPosture["limbs"] =
      posture.limbs;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = left
        ? besideLeft
        : besideRight;

    // An arm already written as joints keeps the shoulder it was written
    // with: only the forearm's twist and the wrist are this solve's. Read
    // back off the resolved pose, a planned arm's shoulder came out as
    // another reading of the three angles, and the frames before a hold
    // (where the attitude is held) showed the elbow 105 mm from where the
    // hold's own first frame (the plan's arm as written) shows it.
      const authored: readonly [number, number, number] | undefined =
      (left ? leftArm : rightArm) === undefined
        ? posture.joints[upper]
        : undefined;
      const shoulder: readonly [number, number, number] =
      authored ?? triple(placed[upperAt]);
      function written(
      forearm: readonly [number, number, number],
      wrist: readonly [number, number, number],
    ): IAutoMovieMotionHumanPosture {
        return {
          ...posture,
          joints: {
            ...posture.joints,
            [upper]: shoulder,
            [lower]: forearm,
            [hand]: wrist,
          },
          limbs,
        };
      }
      const forearm: [number, number, number] = triple(placed[lowerAt]);
      const first: [number, number, number] = readWrist(
        armBones(pose)[lowerAt]!.worldRotation,
        rotation,
      );
      if (preserveForearm) return written(forearm, first);

    // What the wrist leaves of the turn about the forearm's length.
      const shown: IAutoMovieResolvedBones = bones(written(forearm, first));
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          shown[handAt]!.worldPosition,
          shown[lowerAt]!.worldPosition,
        ),
      );
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        shown[handAt]!.worldRotation,
      );
      const residual: number = twist(
        AutoMovieEngineQuaternion.multiply(rotation, turn),
        along,
      );
      if (Math.abs(residual) <= 1e-3) return written(forearm, first);

    // The forearm's clinical twist per degree about its axis, read off the
    // rig, and the forearm turned by the residual, clamped to its range.
      const nudged: IAutoMovieResolvedBones = bones(
        written([forearm[0], forearm[1], forearm[2] + 1], first),
      );
      const rate: number = twist(
        AutoMovieEngineQuaternion.multiply(nudged[handAt]!.worldRotation, turn),
        along,
      );
      if (Math.abs(rate) <= 1e-6) return written(forearm, first);
      const turned: IAutoMovieJointPose = clampForearm({
        bone: lower,
        flexion: forearm[0],
        abduction: forearm[1],
        twist: forearm[2] + residual / rate,
      });
      const next: [number, number, number] = [
        forearm[0],
        forearm[1],
        turned.twist ?? forearm[2],
      ];
      return written(
      next,
      readWrist(bones(written(next, first))[lowerAt]!.worldRotation, rotation),
    );
    };
  }
}

/*
 * The wrist solve. The rest, axes, domain, decomposition and clamp are the
 * body's; the local quaternion and decompose-then-clamp run on every incoming
 * attitude, with first-bone rest/constraint and last-declared axes precedence.
 */
function prepareWrist(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanoidBone,
): (
  forearm: IAutoMovieQuaternion,
  rotation: IAutoMovieQuaternion,
) => [number, number, number] {
  // The hand's rest, axes, rotation domain and range clamp, prepared once.
  const found: IAutoMovieBone | undefined = readHumanBone(body, hand);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    found?.rest.rotation ?? AutoMovieEngineQuaternion.identity(),
  );
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    AutoMovieEngineKinematics.skeletonJointAxes(
      body.skeleton,
      AutoMovieEngineHumanoidJointAxes,
    );
  const domain: IAutoMovieJointRotationDomain = {
    bone: hand,
    constraint: AutoMovieEngineKinematics.getConstraint(
      hand,
      found?.constraint ?? null,
    ),
  };
  const decompose: ReturnType<
    typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation
  > = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    axes[hand],
    AutoMovieEngineHumanoidRestFrame[hand],
    domain,
  );
  const clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    AutoMovieEngineKinematics.prepareClampJointToSkeletonResolved(
      hand,
      found,
      (): IAutoMovieJointRotationFrame | undefined =>
        domain.constraint === null ||
        domain.constraint.swingTwist === undefined ||
        domain.constraint.swingTwist === null
          ? undefined
          : AutoMovieEngineSwingTwistRange.fromAxes(hand, axes[hand]),
    );
  return (
    forearm: IAutoMovieQuaternion,
    rotation: IAutoMovieQuaternion,
  ): [number, number, number] => {
    const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        inverse,
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(forearm),
          rotation,
        ),
      ),
    );
    const angles: ReturnType<typeof decompose> = decompose(local);
    const joint: IAutoMovieJointPose = clamp({
      bone: hand,
      flexion: angles.flexion,
      abduction: angles.abduction,
      twist: angles.twist,
    });
    return [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
  };
}

/*
 * The turn of a rotation about a unit axis, degrees in [-180, 180]: the twist
 * of its swing-twist split, retaining atan2's signed endpoints.
 */
function twist(q: IAutoMovieQuaternion, axis: IAutoMovieVector3): number {
  const n: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(q);
  const sign: number = n.w < 0 ? -1 : 1;
  return (
    (2 *
      Math.atan2(
        sign * (n.x * axis.x + n.y * axis.y + n.z * axis.z),
        sign * n.w,
      ) *
      180) /
    Math.PI
  );
}
