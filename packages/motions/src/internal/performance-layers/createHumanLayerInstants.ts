import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { FADE as HUMAN_SEGMENT_CLOCK_FADE } from "../action-placement/human-segment-clock/FADE";

/** Emit onset, full, offset, and end in display order, capping fade at half the window. */
export function createHumanLayerInstants(
  start: number,
  end: number,
  fade: number | undefined,
): IAutoMovieScheduleCue[] {
  const ramp: number = Math.max(
    0,
    Math.min(fade ?? HUMAN_SEGMENT_CLOCK_FADE, (end - start) / 2),
  );
  return [
    { name: "onset", time: start },
    { name: "full", time: start + ramp },
    { name: "offset", time: end - ramp },
    { name: "end", time: end },
  ];
}
