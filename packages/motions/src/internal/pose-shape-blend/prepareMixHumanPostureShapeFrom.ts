import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_POSTURE_DIGITS } from "../../posture/internal/HUMAN_POSTURE_DIGITS";

/** Blend a settled posture to a live target, retaining exact endpoints. */
export function prepareMixHumanPostureShapeFrom(
  from: Shape,
): (to: Shape, weight: number) => Shape {
  const bones: readonly AutoMovieHumanoidBone[] = Object.keys(
    from.joints,
  ) as AutoMovieHumanoidBone[];
  const angles = bones.map((bone) => from.joints[bone]!);
  const limbs = (["leftArm", "rightArm", "leftLeg", "rightLeg"] as const)
    .map((limb) => ({ limb, goal: from.limbs[limb] }));
  const digits = HUMAN_POSTURE_DIGITS.map((digit) => ({
    digit,
    goal: from.digits?.[digit],
  }));
  return (to: Shape, weight: number): Shape => {
    if (weight <= 0) return from;
    if (weight >= 1) return to;
    const joints: Shape["joints"] = {};
    bones.forEach((bone, index) => {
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
          gripped[digit] = { ...goal, point: move(goal.point, target.point, weight) };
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

type Shape = Pick<
  IAutoMovieMotionHumanPosture,
  "joints" | "limbs" | "digits" | "compression"
>;

type Angles = readonly [number, number, number];

const ZERO_ANGLES: Angles = [0, 0, 0];

function lerp(a: number, b: number, weight: number): number {
  return a + (b - a) * weight;
}

function joint(a: Angles, b: Angles, weight: number): Angles {
  return [
    lerp(a[0], b[0], weight),
    lerp(a[1], b[1], weight),
    lerp(a[2], b[2], weight),
  ];
}

function move(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  weight: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    a,
    AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(b, a), weight),
  );
}
