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

import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import { prepareOmitHumanLimbs } from "../../posture/internal/omitHumanLimbs";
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
  for (const limb of HUMAN_POSTURE_LIMBS) {
    const held: ILimb = prepareLimb(limb);
    const a: IAutoMovieHumanLimbGoal | undefined = held.read(from.limbs);
    const b: IAutoMovieHumanLimbGoal | undefined = held.read(to.limbs);
    if (a?.rotation === undefined || b?.rotation === undefined) continue;
    turns.push({
      limb: held,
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
  // The handed-off limbs, in the order the key postures list them.
  const handoffs: IHandoff[] = [];
  for (const limb of HUMAN_POSTURE_LIMBS) {
    const fitted: Joints | undefined = handoff[limb];
    if (fitted === undefined) continue;
    const goalFirst: boolean = prepareLimb(limb).read(from.limbs) !== undefined;
    handoffs.push({
      omit: prepareOmitHumanLimbs([limb]),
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
    });
  }
  // The hips travel between the keys while the pelvis turns about them, swinging about feet kept on their stirrups so no leg is stretched or folded past both ends.
  const swing: (ratio: number) => IAutoMovieVector3 =
    HumanMountedPaths.prepareSwing(
      before,
      after,
      HumanMountedPaths.pivot(from, to),
    );
  // The legs that rise over the carrier, the left first.
  const legs: IArc[] = [];
  if (arc.left !== undefined)
    legs.push({
      limb: prepareLimb("leftLeg"),
      rise: AutoMovieEngineVector3.subtract(
        arc.left,
        AutoMovieEngineVector3.lerp(
          from.limbs.leftLeg!.point,
          to.limbs.leftLeg!.point,
          0.5,
        ),
      ),
    });
  if (arc.right !== undefined)
    legs.push({
      limb: prepareLimb("rightLeg"),
      rise: AutoMovieEngineVector3.subtract(
        arc.right,
        AutoMovieEngineVector3.lerp(
          from.limbs.rightLeg!.point,
          to.limbs.rightLeg!.point,
          0.5,
        ),
      ),
    });
  return (
    local: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    if (!(ratio > 0 && ratio < 1)) return local;
    let out: IAutoMovieMotionHumanPosture = local;
    for (const turn of turns) {
      const goal: IAutoMovieHumanLimbGoal | undefined = turn.limb.read(
        out.limbs,
      );
      if (goal === undefined) continue;
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.slerp(
        turn.from,
        turn.to,
        ratio,
      );
      out = {
        ...out,
        limbs: turn.limb.write(out.limbs, {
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
    for (const { omit, bones } of handoffs) {
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...out.joints,
      };
      for (const { bone, a, b } of bones)
        joints[bone] = [
          a[0] + (b[0] - a[0]) * ratio,
          a[1] + (b[1] - a[1]) * ratio,
          a[2] + (b[2] - a[2]) * ratio,
        ];
      out = { ...out, limbs: omit(out.limbs), joints };
    }
    out = {
      ...out,
      root: AutoMovieEngineVector3.add(
        out.root,
        AutoMovieEngineVector3.subtract(swing(ratio), hipsOf(out)),
      ),
    };
    for (const { limb, rise } of legs) {
      const goal: IAutoMovieHumanLimbGoal = limb.read(out.limbs)!;
      out = {
        ...out,
        limbs: limb.write(out.limbs, {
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
 * A limb's field of a posture's limbs: the reader of its goal and the writer
 * of a goal there.
 */
interface ILimb {
  read: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieHumanLimbGoal | undefined;
  write: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture["limbs"];
}

/*
 * The reader and the writer of a limb's field.
 */
function prepareLimb(limb: AutoMovieHumanLimb): ILimb {
  switch (limb) {
    case "leftArm":
      return {
        read: (limbs) => limbs.leftArm,
        write: (limbs, goal) => ({ ...limbs, leftArm: goal }),
      };
    case "rightArm":
      return {
        read: (limbs) => limbs.rightArm,
        write: (limbs, goal) => ({ ...limbs, rightArm: goal }),
      };
    case "leftLeg":
      return {
        read: (limbs) => limbs.leftLeg,
        write: (limbs, goal) => ({ ...limbs, leftLeg: goal }),
      };
    case "rightLeg":
      return {
        read: (limbs) => limbs.rightLeg,
        write: (limbs, goal) => ({ ...limbs, rightLeg: goal }),
      };
  }
}

/*
 * A limb's end turned between the rotations of two keys.
 */
interface ITurn {
  limb: ILimb;
  from: IAutoMovieQuaternion;
  to: IAutoMovieQuaternion;
  ball: IAutoMovieVector3 | undefined;
}

/*
 * A handed-off limb: each bone's angles blended from `a` to `b`.
 */
interface IHandoff {
  omit: (
    goals: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieMotionHumanPosture["limbs"];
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
  limb: ILimb;
  rise: IAutoMovieVector3;
}

/*
 * A limb's joints by bone, clinical degrees `[flexion, abduction, twist]`.
 */
type Joints = IAutoMovieMotionHumanPosture["joints"];
