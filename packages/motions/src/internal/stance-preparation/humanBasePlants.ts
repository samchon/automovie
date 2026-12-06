import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * Both feet planted on the ground for a share of an action.
 * Parameter start: Ratio of the plan the plants start at.
 * Parameter end: Ratio of the plan the plants end at.
 * Returns: The left foot's window, then the right foot's.
 */
export function humanBasePlants(
  start: number = 0,
  end: number = 1,
): IAutoMovieMotionHumanContactWindow[] {
  return (["leftFoot", "rightFoot"] as const).map(
    (part: "leftFoot" | "rightFoot"): IAutoMovieMotionHumanContactWindow => ({
      part,
      kind: "plant",
      start,
      end,
      support: { kind: "ground" },
    }),
  );
}
