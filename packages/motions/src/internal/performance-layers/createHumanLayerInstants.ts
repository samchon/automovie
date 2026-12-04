import type { IAutoMovieScheduleCue } from "@automovie/interface";
import { HumanSegmentClock } from "../../perform/internal/HumanSegmentClock";

/** Emit onset, full, offset, and end in display order, capping fade at half the window. */
export function createHumanLayerInstants(
  start: number,
  end: number,
  fade: number | undefined,
): IAutoMovieScheduleCue[] {
  const ramp: number = Math.max(
    0,
    Math.min(fade ?? HumanSegmentClock.FADE, (end - start) / 2),
  );
  return [
    { name: "onset", time: start },
    { name: "full", time: start + ramp },
    { name: "offset", time: end - ramp },
    { name: "end", time: end },
  ];
}
