import type { IAutoMovieMotionHumanChiSau, IAutoMovieMotionClock } from "@automovie/interface";
import { motionClock } from "../../phase-clock/motionClock";

import { CYCLE as CHI_SAU_CYCLE } from "./CYCLE";
import { BLEND as CHI_SAU_BLEND } from "./BLEND";

/**
 * Chi sau's timetable: `count` cycles of `CYCLE` (four by default) unless a
 * duration is given, joined and parted over a blend of `BLEND` or a quarter
 * of the whole, whichever is shorter.
 * Parameter p: The cycles and the duration.
 * Returns: The clock with `joined` and `parted`.
 */
export function timetable(
  p: Pick<IAutoMovieMotionHumanChiSau.IParams, "count" | "duration">,
): IAutoMovieMotionClock {
  const duration: number = p.duration ?? (p.count ?? 4) * CHI_SAU_CYCLE;
  const blend: number = Math.min(CHI_SAU_BLEND, duration / 4);
  return motionClock(duration, [
    { name: "joined", time: blend },
    { name: "parted", time: duration - blend },
  ]);
}
