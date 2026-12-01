import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Carry each hand that grips a moving crutch from the support trajectory onto the
 * crutch's own track.
 *
 * A support sequence solves its keys with each hand on its crutch's grip where
 * the crutch stands at that key, and between two keys it lays the held hand's
 * goal on a minimum-jerk chord from one key's grip to the next
 * (`prepareSupportInterval`). A crutch advancing between those keys travels its
 * own trajectory instead (lifted clear of the floor, or up and over a nosing), so
 * the law hands this function, per side, the crutch grip's offset from that
 * chord at the current second, and the hand's goal and elbow pole are
 * translated by it: the hand stays on the grip it holds, and at each key, where
 * the offset is zero, the posture is the support's own.
 * Parameter posture: The support sequence's posture at a second.
 * Parameter offset: Per side, the crutch grip's world offset from the support chord
 * at that second in metres, zero where the crutch stands still.
 * Returns: The posture with each carried hand's goal on its crutch's grip; the
 * same posture when no hand moves.
 */
export function prepareCarryCrutchHands(): (
  posture: IAutoMovieMotionHumanPosture,
  offset: (side: AutoMovieHumanSide) => IAutoMovieVector3,
) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
    offset: (side: AutoMovieHumanSide) => IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture => {
    let limbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
    for (const side of ["left", "right"] as const) {
      const goal: IAutoMovieHumanLimbGoal | undefined =
        side === "left" ? limbs.leftArm : limbs.rightArm;
      if (goal === undefined) continue;
      const by: IAutoMovieVector3 = offset(side);
      if (by.x === 0 && by.y === 0 && by.z === 0) continue;
      const carried: IAutoMovieHumanLimbGoal = {
        ...goal,
        point: AutoMovieEngineVector3.add(goal.point, by),
        ...(goal.bend === undefined
          ? {}
          : { bend: AutoMovieEngineVector3.add(goal.bend, by) }),
      };
      limbs = {
        ...limbs,
        ...(side === "left" ? { leftArm: carried } : { rightArm: carried }),
      };
    }
    return limbs === posture.limbs ? posture : { ...posture, limbs };
  };
}
