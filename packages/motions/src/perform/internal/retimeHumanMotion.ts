import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { retimeHumanPart } from "../../compose/prepared/retimeHumanPart";

/*
 * A prepared motion played slower or faster by its data alone: its keys scale
 * in time about its start, and what it states as shares of its duration stays.
 *
 * Scaling time by a factor keeps a path and divides every speed on it by that
 * factor (Hollerbach 1984, "Dynamic scaling of manipulator trajectories", J
 * Dyn Syst Meas Control 106:102).
 */
export function retimeHumanMotion(
  motion: IAutoMovieMotionHumanPrepared,
  scale: number,
): IAutoMovieMotionHumanPrepared {
  if (scale === 1) return motion;
  const { duration, contacts, holds, wears, mounts, events }: IAutoMovieMotionHumanPrepared =
    motion;
  return {
    ...motion,
    ...retimeHumanPart(motion, {
      offset: 0,
      scale,
      from: duration,
      to: duration * scale,
    }),
    duration: duration * scale,
    contacts,
    holds,
    wears,
    mounts,
    events,
  };
}
