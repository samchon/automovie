import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

import { HUMAN_POSTURE_DIGITS } from "../hand-kinematics/HUMAN_POSTURE_DIGITS";
import { PREPARE_MIX_HUMAN_POSTURE_SHAPE_FROM_ZERO_ANGLES as ZERO_ANGLES } from "./PREPARE_MIX_HUMAN_POSTURE_SHAPE_FROM_ZERO_ANGLES";
import type { PrepareMixHumanPostureShapeFromShape as Shape } from "./PrepareMixHumanPostureShapeFromShape";
import { prepareMixHumanPostureShapeFromJoint as joint } from "./prepareMixHumanPostureShapeFromJoint";
import { prepareMixHumanPostureShapeFromLerp as lerp } from "./prepareMixHumanPostureShapeFromLerp";
import { prepareMixHumanPostureShapeFromMove as move } from "./prepareMixHumanPostureShapeFromMove";

/** Blend a settled posture to a live target, retaining exact endpoints. */
export function prepareMixHumanPostureShapeFrom(
  from: Shape,
): (to: Shape, weight: number) => Shape {
  const bones: readonly AutoMovieHumanoidBone[] = Object.keys(
    from.joints,
  ) as AutoMovieHumanoidBone[];
  const angles: readonly NonNullable<Shape["joints"][AutoMovieHumanoidBone]>[] =
    bones.map(
      (
        bone: AutoMovieHumanoidBone,
      ): NonNullable<Shape["joints"][AutoMovieHumanoidBone]> =>
        from.joints[bone]!,
    );
  const limbs: readonly {
    limb: AutoMovieHumanLimb;
    goal: IAutoMovieHumanLimbGoal | undefined;
  }[] = (["leftArm", "rightArm", "leftLeg", "rightLeg"] as const).map(
    (
      limb: AutoMovieHumanLimb,
    ): { limb: AutoMovieHumanLimb; goal: IAutoMovieHumanLimbGoal | undefined } => ({
      limb,
      goal: from.limbs[limb],
    }),
  );
  const digits: readonly {
    digit: (typeof HUMAN_POSTURE_DIGITS)[number];
    goal: IAutoMovieHumanDigitGoal | undefined;
  }[] = HUMAN_POSTURE_DIGITS.map(
    (
      digit: (typeof HUMAN_POSTURE_DIGITS)[number],
    ): {
      digit: (typeof HUMAN_POSTURE_DIGITS)[number];
      goal: IAutoMovieHumanDigitGoal | undefined;
    } => ({
      digit,
      goal: from.digits?.[digit],
    }),
  );
  return (to: Shape, weight: number): Shape => {
    if (weight <= 0) return from;
    if (weight >= 1) return to;
    const joints: Shape["joints"] = {};
    bones.forEach((bone: AutoMovieHumanoidBone, index: number): void => {
      joints[bone] = joint(angles[index]!, to.joints[bone] ?? ZERO_ANGLES, weight);
    });
    for (const bone of Object.keys(to.joints) as AutoMovieHumanoidBone[])
      if (joints[bone] === undefined)
        joints[bone] = joint(ZERO_ANGLES, to.joints[bone]!, weight);
    const held: Shape["limbs"] = {};
    for (const { limb, goal } of limbs) {
      const target: IAutoMovieHumanLimbGoal | undefined = to.limbs[limb];
      if (goal !== undefined && target !== undefined)
        held[limb] = {
          ...goal,
          point: move(goal.point, target.point, weight),
          bend: move(goal.bend, target.bend, weight),
        };
      else if (goal !== undefined || target !== undefined)
        held[limb] = goal ?? target;
    }
    const gripped: Shape["digits"] =
      from.digits === undefined && to.digits === undefined ? undefined : {};
    if (gripped !== undefined)
      for (const { digit, goal } of digits) {
        const target: IAutoMovieHumanDigitGoal | undefined = to.digits?.[digit];
        if (goal !== undefined && target !== undefined)
          gripped[digit] =
            { ...goal, point: move(goal.point, target.point, weight) };
        else if (goal !== undefined || target !== undefined)
          gripped[digit] = goal ?? target;
      }
    const compression: number | undefined =
      from.compression === undefined && to.compression === undefined
        ? undefined
        : lerp(from.compression ?? 0, to.compression ?? 0, weight);
    return {
      joints,
      limbs: held,
      ...(gripped === undefined ? {} : { digits: gripped }),
      ...(compression === undefined ? {} : { compression }),
    };
  };
}
