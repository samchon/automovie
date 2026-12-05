import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * Another performer's body as an arm goal's obstacles: a law whose hand works
 * on a partner (a hat set on a crown, a jacket held at a collar, a ring slipped
 * on a finger) lays the partner's posed segments on its arm's goal at each
 * second, as `clear` (segments the forearm keeps clear of) and `rests`
 * (segments a palm lies on), so the arm planner keeps the arm out of the
 * partner the way it keeps it out of its own trunk (`HumanArmClearance`).
 */

/**
 * A posture whose limb goal also keeps clear of, or rests on, a partner's
 * segments.
 * Parameter limb: The arm whose goal is extended; a posture without that goal is
 * returned unchanged.
 * Returns: The reader of the posture with the goal's `clear` and `rests`
 * extended, from the law's posture, the segments the forearm keeps clear of and
 * the segments the palm lies on, none when absent.
 */
export function prepareHumanPartnerClearOnto(
  limb: AutoMovieHumanLimb,
): (
  posture: IAutoMovieMotionHumanPosture,
  clear: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  rests?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
    clear: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    rests: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
  ): IAutoMovieMotionHumanPosture => {
    const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
    if (goal === undefined) return posture;
    return {
      ...posture,
      limbs: {
        ...posture.limbs,
        [limb]: {
          ...goal,
          clear: [...(goal.clear ?? []), ...clear],
          ...(rests.length === 0 && goal.rests === undefined
            ? {}
            : { rests: [...(goal.rests ?? []), ...rests] }),
        },
      },
    };
  };
}
