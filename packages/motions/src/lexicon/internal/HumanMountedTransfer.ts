import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanMountedPaths } from "./HumanMountedPaths";

/*
 * Shape a transfer between two keys at a ratio of it, on the blended posture:
 * each limb end turns the same ratio as it moves (a foot kept on its rest
 * turning about its ball), each handed-off limb blends joints to joints, the
 * hips swing between the keys about the feet kept on their stirrups
 * (`HumanMountedPaths.prepareSwing`), and a leg rises over the carrier on its
 * arc. Outside a transfer (ratio 0 or 1) the posture is left as blended.
 * Parameter from: The transfer's first key.
 * Parameter to: The transfer's second key.
 * Parameter pivot: The ball each foot kept on its rest pivots about, by side.
 * Parameter handoff: Each handed-off limb's fitted joints by bone.
 * Parameter arc: Each leg's arc over the carrier, by side.
 * Parameter before: The hips at the first key.
 * Parameter after: The hips at the second key.
 * Parameter hipsOf: The hips of a posture.
 * Returns: A reader of the keys' blend at the ratio, the contact's frame, and
 * the transfer's ratio, giving the blend reshaped.
 */
export function prepareHumanMountedTransfer(
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
  pivot: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  handoff: Partial<Record<AutoMovieHumanLimb, Joints>>,
  arc: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  before: IAutoMovieVector3,
  after: IAutoMovieVector3,
  hipsOf: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3,
): (
  local: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  // A transfer between two keys turns each limb's end the same ratio as it moves it, rather than holding the earlier key's turn until it snaps at the arrival; a foot kept on its rest turns about the ball on it, so the ball stays on the rest.
  const turns: ITurn[] = [];
  for (const limb of [
    "leftArm",
    "rightArm",
    "leftLeg",
    "rightLeg",
  ] as const) {
    const a: IAutoMovieHumanLimbGoal | undefined = from.limbs[limb];
    const b: IAutoMovieHumanLimbGoal | undefined = to.limbs[limb];
    if (a?.rotation === undefined || b?.rotation === undefined) continue;
    turns.push({
      limb,
      from: a.rotation,
      to: b.rotation,
      ball:
        limb === "leftLeg"
          ? pivot.left
          : limb === "rightLeg"
            ? pivot.right
            : undefined,
    });
  }
  const handoffs: IHandoff[] = (
    Object.entries(handoff) as [AutoMovieHumanLimb, Joints][]
  ).map(([limb, fitted]: [AutoMovieHumanLimb, Joints]): IHandoff => {
    const goalFirst: boolean = from.limbs[limb] !== undefined;
    return {
      limb,
      bones: (
        Object.entries(fitted) as [
          AutoMovieHumanoidBone,
          readonly [number, number, number],
        ][]
      ).map(
        ([bone, angles]: [
          AutoMovieHumanoidBone,
          readonly [number, number, number],
        ]): IBlend => {
          const other: readonly [number, number, number] = (
            goalFirst ? to : from
          ).joints[bone] ?? [0, 0, 0];
          const [a, b] = goalFirst ? [angles, other] : [other, angles];
          return { bone, a, b };
        },
      ),
    };
  });
  // The hips travel between the keys while the pelvis turns about them, swinging about feet kept on their stirrups so no leg is stretched or folded past both ends.
  const swing: (ratio: number) => IAutoMovieVector3 =
    HumanMountedPaths.prepareSwing(
      before,
      after,
      HumanMountedPaths.pivot(from, to),
    );
  const legs: IArc[] = (
    Object.entries(arc) as [AutoMovieHumanSide, IAutoMovieVector3][]
  ).map(([side, over]: [AutoMovieHumanSide, IAutoMovieVector3]): IArc => {
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      (side === "left" ? from.limbs.leftLeg : from.limbs.rightLeg)!.point,
      (side === "left" ? to.limbs.leftLeg : to.limbs.rightLeg)!.point,
      0.5,
    );
    return { side, rise: AutoMovieEngineVector3.subtract(over, middle) };
  });
  return (
    local: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    if (!(ratio > 0 && ratio < 1)) return local;
    let out: IAutoMovieMotionHumanPosture = local;
    for (const turn of turns) {
      const goal: IAutoMovieHumanLimbGoal | undefined = out.limbs[turn.limb];
      if (goal === undefined) continue;
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.slerp(
        turn.from,
        turn.to,
        ratio,
      );
      out = {
        ...out,
        limbs: lay(out.limbs, turn.limb, {
          ...goal,
          rotation,
          ...(turn.ball === undefined || goal.contact === undefined
            ? {}
            : {
                point: AutoMovieEngineVector3.subtract(
                  turn.ball,
                  AutoMovieEngineQuaternion.rotateVector(rotation, goal.contact),
                ),
              }),
        }),
      };
    }
    for (const { limb, bones } of handoffs) {
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...out.joints,
      };
      for (const { bone, a, b } of bones)
        joints[bone] = [
          a[0] + (b[0] - a[0]) * ratio,
          a[1] + (b[1] - a[1]) * ratio,
          a[2] + (b[2] - a[2]) * ratio,
        ];
      out = { ...out, limbs: drop(out.limbs, limb), joints };
    }
    out = {
      ...out,
      root: AutoMovieEngineVector3.add(
        out.root,
        AutoMovieEngineVector3.subtract(swing(ratio), hipsOf(out)),
      ),
    };
    for (const { side, rise } of legs) {
      const goal: IAutoMovieHumanLimbGoal = (
        side === "left" ? out.limbs.leftLeg : out.limbs.rightLeg
      )!;
      out = {
        ...out,
        limbs: lay(out.limbs, side === "left" ? "leftLeg" : "rightLeg", {
          ...goal,
          point: AutoMovieEngineVector3.add(
            goal.point,
            AutoMovieEngineVector3.scale(rise, 4 * ratio * (1 - ratio)),
          ),
        }),
      };
    }
    return out;
  };
}

/*
 * The limbs with one limb's goal set.
 */
function lay(
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieMotionHumanPosture["limbs"] {
  if (limb === "leftArm") return { ...limbs, leftArm: goal };
  if (limb === "rightArm") return { ...limbs, rightArm: goal };
  if (limb === "leftLeg") return { ...limbs, leftLeg: goal };
  return { ...limbs, rightLeg: goal };
}

/*
 * The limbs without one limb's goal.
 */
function drop(
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  limb: AutoMovieHumanLimb,
): IAutoMovieMotionHumanPosture["limbs"] {
  const { leftArm, rightArm, leftLeg, rightLeg }: IAutoMovieMotionHumanPosture["limbs"] =
    limbs;
  return {
    ...(limb === "leftArm" || leftArm === undefined ? {} : { leftArm }),
    ...(limb === "rightArm" || rightArm === undefined ? {} : { rightArm }),
    ...(limb === "leftLeg" || leftLeg === undefined ? {} : { leftLeg }),
    ...(limb === "rightLeg" || rightLeg === undefined ? {} : { rightLeg }),
  };
}

/*
 * A limb's end turned between the rotations of two keys.
 */
interface ITurn {
  limb: AutoMovieHumanLimb;
  from: IAutoMovieQuaternion;
  to: IAutoMovieQuaternion;
  ball: IAutoMovieVector3 | undefined;
}

/*
 * A handed-off limb: each bone's angles blended from `a` to `b`.
 */
interface IHandoff {
  limb: AutoMovieHumanLimb;
  bones: IBlend[];
}

/*
 * One bone's angles at the first key and at the second.
 */
interface IBlend {
  bone: AutoMovieHumanoidBone;
  a: readonly [number, number, number];
  b: readonly [number, number, number];
}

/*
 * A leg's rise over the carrier, metres, from the middle of its way.
 */
interface IArc {
  side: AutoMovieHumanSide;
  rise: IAutoMovieVector3;
}

/*
 * A limb's joints by bone, clinical degrees `[flexion, abduction, twist]`.
 */
type Joints = IAutoMovieMotionHumanPosture["joints"];
