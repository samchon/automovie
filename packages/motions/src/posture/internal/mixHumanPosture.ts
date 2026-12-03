import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_POSTURE_DIGITS } from "./HUMAN_POSTURE_DIGITS";

/*
 * A posture part of the way from one to another: the weight of an additive
 * layer, as an animator's layer weight scales what the layer adds.
 *
 * `from` is the posture without the layer and `to` the posture with it. The
 * root, the heading, the tips and every joint angle move by the weight; a joint
 * only one of them sets counts as zero in the other. A limb goal both set moves
 * its point and its bend by the weight and keeps everything else of `from` (its
 * planting, its contact, its attachment), since a layer adds to a goal and
 * never changes what holds it; a goal only one of them sets is kept as that one
 * has it. A digit goal moves its point the same way and keeps the rest of
 * `from`'s (its surface, its facing, its attachment), so a hand's grip holds
 * through the mix as it does at both ends. A whole-body `rotation` blends as a
 * rotation, the shorter-arc slerp of the two turns at constant angular speed
 * with a line between their points; a posture without one counts as the
 * identity turn about the other's point.
 * Parameter from: The posture at weight 0.
 * Parameter to: The posture at weight 1.
 * Returns: The reader of the mixed posture, `from` itself at 0 and `to` itself at
 * 1, from the weight in [0, 1].
 */
export function prepareMixHumanPosture(
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
): (weight: number) => IAutoMovieMotionHumanPosture {
  const joints = prepareJoints(from.joints, to.joints);
  const limbs = (["leftArm", "rightArm", "leftLeg", "rightLeg"] as const)
    .map((limb) => ({
      limb,
      read: prepareLimb(from.limbs[limb], to.limbs[limb]),
    }));

  // A digit goal either posture holds is kept through the mix, as a limb
  // goal is: a grip dropped between the ends would open the hand mid-blend.
  const digits =
    from.digits === undefined && to.digits === undefined
      ? undefined
      : HUMAN_POSTURE_DIGITS.map((digit) => ({
          digit,
          read: prepareDigit(from.digits?.[digit], to.digits?.[digit]),
        }));

  // A whole-body turn blends as a rotation: the shorter-arc slerp of the two
  // turns and a line between their points, a missing one the identity turn
  // about the other's point.
  const rotation = prepareRotation(from.rotation, to.rotation);

  // The chest's compression blends linearly, absent reading as none.
  const compression =
    from.compression === undefined && to.compression === undefined
      ? undefined
      : prepareLerp(from.compression ?? 0, to.compression ?? 0);
  const root = prepareMove(from.root, to.root);
  const yaw = prepareLerp(from.yaw, to.yaw);
  const pitch = prepareLerp(from.pitch, to.pitch);
  const roll = prepareLerp(from.roll, to.roll);
  return (weight: number): IAutoMovieMotionHumanPosture => {
    if (weight <= 0) return from;
    if (weight >= 1) return to;
    const held: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { limb, read } of limbs) {
      const goal: IAutoMovieHumanLimbGoal | undefined = read(weight);
      if (goal !== undefined) held[limb] = goal;
    }
    const gripped: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
    for (const { digit, read } of digits ?? []) {
      const goal: IAutoMovieHumanDigitGoal | undefined = read(weight);
      if (goal !== undefined) gripped[digit] = goal;
    }
    return {
      root: root(weight),
      yaw: yaw(weight),
      pitch: pitch(weight),
      roll: roll(weight),
      joints: joints(weight),
      limbs: held,
      ...(rotation === undefined ? {} : { rotation: rotation(weight) }),
      ...(digits === undefined ? {} : { digits: gripped }),
      ...(compression === undefined
        ? {}
        : { compression: compression(weight) }),
    };
  };
}

/** Prepare the shape blend from a settled posture to a live target. */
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

/*
 * A number between two, by weight.
 */
function prepareLerp(a: number, b: number): (weight: number) => number {
  const apart: number = b - a;
  return (weight: number): number => a + apart * weight;
}

/*
 * A point between two, by weight.
 */
function prepareMove(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): (weight: number) => IAutoMovieVector3 {
  const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  return (weight: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(a, AutoMovieEngineVector3.scale(apart, weight));
}

/*
 * The joints either posture sets, the other's an absent zero: the first's, then
 * those the second alone sets.
 */
function prepareJoints(
  from: IAutoMovieMotionHumanPosture["joints"],
  to: IAutoMovieMotionHumanPosture["joints"],
): (weight: number) => IAutoMovieMotionHumanPosture["joints"] {
  const bones = Object.keys({ ...from, ...to }) as AutoMovieHumanoidBone[];
  const joints = bones.map((bone) => {
    const a: readonly [number, number, number] = from[bone] ?? [0, 0, 0];
    const b: readonly [number, number, number] = to[bone] ?? [0, 0, 0];
    return {
      bone,
      flexion: prepareLerp(a[0], b[0]),
      abduction: prepareLerp(a[1], b[1]),
      twist: prepareLerp(a[2], b[2]),
    };
  });
  return (weight: number): IAutoMovieMotionHumanPosture["joints"] => {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, flexion, abduction, twist } of joints)
      out[bone] = [flexion(weight), abduction(weight), twist(weight)];
    return out;
  };
}

/*
 * A limb goal both postures set, moved by the weight; the one that is set where
 * only one of them sets it.
 */
function prepareLimb(
  a: IAutoMovieHumanLimbGoal | undefined,
  b: IAutoMovieHumanLimbGoal | undefined,
): (weight: number) => IAutoMovieHumanLimbGoal | undefined {
  if (a === undefined || b === undefined)
    return (): IAutoMovieHumanLimbGoal | undefined => a ?? b;
  const point = prepareMove(a.point, b.point);
  const bend = prepareMove(a.bend, b.bend);
  return (weight: number): IAutoMovieHumanLimbGoal => ({
    ...a,
    point: point(weight),
    bend: bend(weight),
  });
}

/*
 * A digit goal both postures set, moved by the weight; the one that is set where
 * only one of them sets it.
 */
function prepareDigit(
  a: IAutoMovieHumanDigitGoal | undefined,
  b: IAutoMovieHumanDigitGoal | undefined,
): (weight: number) => IAutoMovieHumanDigitGoal | undefined {
  if (a === undefined || b === undefined)
    return (): IAutoMovieHumanDigitGoal | undefined => a ?? b;
  const point = prepareMove(a.point, b.point);
  return (weight: number): IAutoMovieHumanDigitGoal => ({
    ...a,
    point: point(weight),
  });
}

/*
 * A whole-body turn between two.
 */
function prepareRotation(
  a: IAutoMovieHumanPostureRotation | undefined,
  b: IAutoMovieHumanPostureRotation | undefined,
): ((weight: number) => IAutoMovieHumanPostureRotation) | undefined {
  if (a === undefined && b === undefined) return undefined;
  const about = prepareMove((a ?? b)!.about, (b ?? a)!.about);
  const first = a?.turn ?? AutoMovieEngineQuaternion.identity();
  const second = b?.turn ?? AutoMovieEngineQuaternion.identity();
  const turn = AutoMovieEngineQuaternion.prepareSlerp(first, second);
  return (weight: number): IAutoMovieHumanPostureRotation => ({
    about: about(weight),
    turn: turn(weight),
  });
}
