import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGymnasticsTakeoff,
} from "@automovie/interface";

/*
 * A take-off at a chosen launch velocity: the jump's own push-off (`jump`),
 * from the planted foot of the entry, aimed so the centre of mass leaves the
 * floor at the velocity the law asks for.
 *
 * The jump takes a landing place and an apex, not a velocity: its vertical
 * launch speed is `sqrt(2 g apex)`, and its horizontal one is the distance from
 * its take-off centre to its landing centre over its flight time. The flight
 * time depends only on the apex and the heights, so moving the landing place by
 * the velocity still missing times that time gives the asked velocity on the
 * next plan; the heading moves with the place, so the correction is made three
 * times. The jump's plan is used up to its `takeoff`; what the body does in the
 * air is the caller's.
 */
export namespace GymnasticsTakeoff {
  /*
   * The push-off's contacts up to the take-off, rescaled to the action that
   * goes on from it: every window the jump declared before its take-off, cut
   * there, so the feet bear exactly where the push-off bears them.
   * Parameter takeoff: The take-off.
   * Parameter end: The whole action's end, seconds.
   * Returns: The windows, ratios of `end`.
   */
  export function contacts(
    takeoff: IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff,
    end: number,
  ): IAutoMovieMotionHumanContactWindow[] {
    const span: number = takeoff.plan.end;
    return takeoff.plan.contacts
      .filter(
        (c: IAutoMovieMotionHumanContactWindow): boolean =>
          c.start * span < takeoff.end,
      )
      .map(
        (
          c: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...c,
          start: (c.start * span) / end,
          end: Math.min(c.end * span, takeoff.end) / end,
        }),
      );
  }
}
