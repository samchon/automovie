import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * Bases of composed actions: the plan whose posture every unclaimed channel
 * keeps.
 *
 * Most actions happen on a body that otherwise stays as it is (a stance, a
 * seat, the posture the action was entered in), so their base is one posture
 * held to the action's end with the supports it stands on. A held base
 * borrows its posture and returns that exact object on every read, including
 * later caller edits.
 */

/**
 * A base that holds one posture.
 * Parameter end: Seconds; the composed action's clock ends there.
 * Parameter posture: The borrowed posture; every read returns this exact object
 * and observes later edits.
 * Parameter contacts: The supports it stands on, ratios of the plan.
 * Returns: The plan.
 */
export function humanBaseStill(
  end: number,
  posture: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanContactWindow[] = [],
): IAutoMovieMotionHumanActionPlan {
  return {
    end,
    events: [],
    contacts: [...contacts],

    // One posture throughout: still over the whole plan.
    still: { start: 0, end },
    posture: (): IAutoMovieMotionHumanPosture => posture,
  };
}
