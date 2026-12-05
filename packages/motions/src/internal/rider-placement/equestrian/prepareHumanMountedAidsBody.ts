import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountedAidsGiven } from "./IHumanMountedAidsGiven";
import { prepareHumanMountedAidsWeight } from "./prepareHumanMountedAidsWeight";
import { HUMAN_MOUNTED_AIDS_SEAT } from "./HUMAN_MOUNTED_AIDS_SEAT";
import { HUMAN_MOUNTED_AIDS_HEEL } from "./HUMAN_MOUNTED_AIDS_HEEL";

/**
 * A posture moved by the leg and seat aids at a second: each leg aid turns
 * its foot about the ball on the stirrup, the heel drawn in (squeeze) or up
 * and back (kick); a seat aid tips the pelvis back.
 * Parameter aids: The aids given.
 * Returns: A reader of local seconds and the posture in the carrier frame,
 * giving the posture with its legs and pelvis moved.
 */
export function prepareHumanMountedAidsBody(
  aids: readonly IHumanMountedAidsGiven[],
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  // The seat aids tip the pelvis; each leg aid turns one foot, in the aids' order.
  const seats: ((t: number) => number)[] = [];
  const legs: IHumanMountedAidsLegStep[] = [];
  for (const aid of aids) {
    const weight: (t: number) => number = prepareHumanMountedAidsWeight(aid);
    if (aid.kind === "seat") seats.push(weight);
    if (aid.kind !== "squeeze" && aid.kind !== "kick") continue;
    for (const side of ["left", "right"] as const) {
      if (aid.side !== undefined && aid.side !== side) continue;
      legs.push({ weight, left: side === "left", kick: aid.kind === "kick" });
    }
  }
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    let out: IAutoMovieMotionHumanPosture = posture;
    for (const weight of seats) {
      const w: number = weight(t);
      if (w !== 0) out = { ...out, pitch: out.pitch - HUMAN_MOUNTED_AIDS_SEAT * w };
    }
    for (const { weight, left, kick } of legs) {
      const w: number = weight(t);
      if (w === 0) continue;
      const goal: IAutoMovieHumanLimbGoal | undefined = left
        ? out.limbs.leftLeg
        : out.limbs.rightLeg;
      if (goal?.contact === undefined || goal.rotation === undefined)
        continue;
      const axis: IAutoMovieVector3 = kick
        ? AutoMovieEngineQuaternion.rotateVector(goal.rotation, {
            x: 1,
            y: 0,
            z: 0,
          })
        : { x: 0, y: left ? -1 : 1, z: 0 };
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
        axis,
      )((kick ? HUMAN_MOUNTED_AIDS_HEEL : -HUMAN_MOUNTED_AIDS_HEEL) * w);
      const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        turn,
        goal.rotation,
      );
      const moved: IAutoMovieHumanLimbGoal = {
        ...goal,
        rotation,
        point: AutoMovieEngineVector3.subtract(
          ball,
          AutoMovieEngineQuaternion.rotateVector(rotation, goal.contact),
        ),
      };
      out = {
        ...out,
        limbs: left
          ? { ...out.limbs, leftLeg: moved }
          : { ...out.limbs, rightLeg: moved },
      };
    }
    return out;
  };
}

/**
 * A leg aid's weight, the foot it turns and whether it kicks.
 */
interface IHumanMountedAidsLegStep {
  weight: (t: number) => number;
  left: boolean;
  kick: boolean;
}
