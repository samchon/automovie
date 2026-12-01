import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { readHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";
import { blendHumanJointBetween } from "../../posture/internal/blendHumanJointBetween";

/*
 * The ground plant after a dismount. At touchdown a leg acquires its own
 * floor placement, with no swivel carried over from its flight. Fit the
 * stance knots with the native contact re-aim, then keep its reached foot
 * turn and actual knee branch. Playback reconstructs the ankle about the
 * fixed stance contact and uses the prepared branch for closed-form placement.
 * Parameter body: The dismounting body.
 * Parameter side: The leg taking the floor.
 * Parameter start: The touchdown, on the action clock.
 * Parameter end: The end of the stance on that clock.
 * Parameter posture: The lower posture with the authored floor goal.
 * Returns: The floor goal and toes at a second of the plant.
 */
export function prepareMountOffFloor(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  start: number,
  end: number,
  posture: (t: number) => IAutoMovieMotionHumanPosture,
): prepareMountOffFloor.Read {
  const left: boolean = side === "left";
  const limb: AutoMovieHumanLimb = left ? "leftLeg" : "rightLeg";
  const foot: AutoMovieHumanoidBone = left ? "leftFoot" : "rightFoot";
  const toes: AutoMovieHumanoidBone = left ? "leftToes" : "rightToes";
  const bones: readonly AutoMovieHumanoidBone[] = [
    left ? "leftUpperLeg" : "rightUpperLeg",
    left ? "leftLowerLeg" : "rightLowerLeg",
    foot,
    toes,
  ];
  // One leg's goal written to its own field, or its seed read for the near fit.
  function goalOf(goal: IAutoMovieHumanLimbGoal): {
    leftLeg?: IAutoMovieHumanLimbGoal;
    rightLeg?: IAutoMovieHumanLimbGoal;
  } {
    return left ? { leftLeg: goal } : { rightLeg: goal };
  }
  const rest: IAutoMovieHumanLimbGoal = (
    left ? posture(end).limbs.leftLeg : posture(end).limbs.rightLeg
  )!;
  const contact: IAutoMovieVector3 = rest.contact!;
  const anchor: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rest.point,
    AutoMovieEngineQuaternion.rotateVector(rest.rotation!, contact),
  );
  const readFoot: IHumanPoseBones = preparePoseBones(body, [foot]);
  const step: number = HUMAN_ARM_TRAJECTORY_STEP;
  const times: readonly number[] =
    AutoMovieEngineMotionSampling.windowSampleTimes(start, end, 1 / step);
  const knots: IKnot[] = [];
  for (const t of times) {
    const at: IAutoMovieMotionHumanPosture = posture(t);
    const asked: IAutoMovieHumanLimbGoal = (
      left ? at.limbs.leftLeg : at.limbs.rightLeg
    )!;
    const previous: IAutoMovieSwivelSeed | null = knots.at(-1)?.seed ?? null;
    const placed: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolveHumanPosture(
        body,
        {
          ...at,
          limbs: goalOf({
            ...asked,
            point: AutoMovieEngineVector3.subtract(
              anchor,
              AutoMovieEngineQuaternion.rotateVector(asked.rotation!, contact),
            ),
          }),
        }, { near: previous === null
          ? undefined
          : left
            ? {
                leftLeg: {
                  ...previous,
                  tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
                },
              }
            : {
                rightLeg: {
                  ...previous,
                  tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
                },
              } },
      );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of placed.pose.joints)
      if (
        joint.bone === bones[0] ||
        joint.bone === bones[1] ||
        joint.bone === foot ||
        joint.bone === toes
      )
        joints[joint.bone] = [
          joint.flexion ?? 0,
          joint.abduction ?? 0,
          joint.twist ?? 0,
        ];
    // A native fallback can still land exactly on the contact. Read its
    // achieved swivel from the real joints instead of keeping the old seed.
    knots.push({
      bend: asked.bend,
      rotation: readFoot(placed.pose)[AutoMovieEngineBoneIndex[foot]]!
        .worldRotation,
      seed: readHumanLimbSeed(body, placed.pose, limb),
      joints,
    });
  }
  const intervals: IInterval[] = knots
    .slice(0, Math.max(1, knots.length - 1))
    .map((a: IKnot, index: number): IInterval => {
      const b: IKnot = knots[index + 1] ?? a;
      // A free knee axis or a degenerate chain has no hinge coordinates. A
      // branch change likewise has no single swivel chart. Keep the actual
      // planted joint endpoints through that interval.
      if (
        a.seed === null ||
        b.seed === null ||
        a.seed.branch !== b.seed.branch
      ) {
        const reads: ReturnType<typeof blends> = blends(bones, a, b);
        return (u: number): prepareMountOffFloor.IPlaced => {
          const joints: IAutoMovieMotionHumanPosture["joints"] = {};
          for (const [bone, read] of reads) joints[bone] = read(u);
          return { joints };
        };
      }
      const from: IAutoMovieSwivelSeed = a.seed;
      const to: IAutoMovieSwivelSeed = b.seed;
      const swivel: number = AutoMovieEngineMath.wrapDegrees(
        to.swivel - from.swivel,
      );
      const toe: JointRead | undefined = blends([toes], a, b)[0]?.[1];
      return (u: number): prepareMountOffFloor.IPlaced => {
        const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.slerp(
          a.rotation,
          b.rotation,
          u,
        );
        return {
          goal: {
            point: AutoMovieEngineVector3.subtract(
              anchor,
              AutoMovieEngineQuaternion.rotateVector(rotation, contact),
            ),
            rotation,
            bend: AutoMovieEngineVector3.lerp(a.bend, b.bend, u),
            planted: true,
            contact,
            seed: { ...from, swivel: from.swivel + u * swivel },
          },
          joints:
            toe === undefined
              ? {}
              : left
                ? { leftToes: toe(u) }
                : { rightToes: toe(u) },
        };
      };
    });
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      times.length,
      (i: number): number => times[i]!,
    );
  return (t: number): prepareMountOffFloor.IPlaced => {
    // The last knot that has begun, kept within the knots that have a next.
    const low: number = Math.max(
      0,
      Math.min(times.length - 2, firstAfter(t) - 1),
    );
    const high: number = Math.min(times.length - 1, low + 1);
    const u: number =
      low === high
        ? 0
        : Math.min(
            1,
            Math.max(0, (t - times[low]!) / (times[high]! - times[low]!)),
          );
    return intervals[low]!(u);
  };

  function blends(
    names: readonly AutoMovieHumanoidBone[],
    a: IKnot,
    b: IKnot,
  ): readonly (readonly [AutoMovieHumanoidBone, JointRead])[] {
    const result: [AutoMovieHumanoidBone, JointRead][] = [];
    for (const bone of names) {
      const from = a.joints[bone];
      const to = b.joints[bone];
      if (from !== undefined && to !== undefined)
        result.push([bone, blendHumanJointBetween(body, bone, from, to)]);
    }
    return result;
  }
}

/*
 * The prepared goal and reader of a dismount stance.
 */
export namespace prepareMountOffFloor {
  /*
   * A hinged foot goal with its toes, or the native joints if not hinged.
   */
  export interface IPlaced {
    goal?: IAutoMovieHumanLimbGoal;
    joints: IAutoMovieMotionHumanPosture["joints"];
  }

  /*
   * A stance's prepared floor placement, in action seconds.
   */
  export type Read = (t: number) => IPlaced;
}

/*
 * The geometry the native contact fit placed at one stance knot.
 */
interface IKnot {
  bend: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  seed: IAutoMovieSwivelSeed | null;
  joints: IAutoMovieMotionHumanPosture["joints"];
}

/*
 * One interval's native joint blend, in clinical degrees.
 */
type JointRead = ReturnType<typeof blendHumanJointBetween>;

/*
 * One prepared interval read by its share.
 */
type IInterval = (u: number) => prepareMountOffFloor.IPlaced;
