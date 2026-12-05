import type { AutoMovieMotionHumanRangeLevel } from "@automovie/interface";

/**
 * How far into the range: `mild` half and `moderate` deep.
 */
export const STRETCH_INTENSITY: Readonly<
  Record<INTENSITYEntryItem, AutoMovieMotionHumanRangeLevel>
> = { mild: "half", moderate: "deep" };

/**
 * The alternatives of `INTENSITYEntryItem`'s site.
 */
type INTENSITYEntryItem = "mild" | "moderate";
