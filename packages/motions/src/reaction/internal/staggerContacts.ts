import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { staggerRecover } from "./staggerRecover";

/*
 * The feet's contact windows of a stagger: each foot is planted on the ground
 * from the action's start, or from its last landing, until its next recovery
 * step starts, and from its last landing to the end.
 * Parameter recovery: The recovery, whose steps name each swing's foot, start and
 * landing in seconds since the push.
 * Parameter duration: The action's duration, seconds.
 * Returns: The plant windows, as shares of the duration, the left foot's first.
 */
export function staggerContacts(
  recovery: staggerRecover.IRecovery,
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  const schedule: staggerRecover.ISchedule = staggerRecover.prepareSchedule(
    recovery.steps,
  );
  return (["left", "right"] as const).flatMap(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow[] => {
      const out: IAutoMovieMotionHumanContactWindow[] = [];
      let landed: number = 0;
      for (const step of schedule.of(side)) {
        if (step.start > landed)
          out.push({
            part: `${side}Foot`,
            kind: "plant",
            from: landed / duration,
            to: step.start / duration,
            support: { kind: "ground" },
          });
        landed = step.land;
      }
      out.push({
        part: `${side}Foot`,
        kind: "plant",
        from: Math.min(1, landed / duration),
        to: 1,
        support: { kind: "ground" },
      });
      return out;
    },
  );
}
