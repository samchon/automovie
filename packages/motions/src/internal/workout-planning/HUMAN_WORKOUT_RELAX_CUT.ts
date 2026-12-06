import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

/** Admit a cut once the figure settles on its stance foot. */
export const HUMAN_WORKOUT_RELAX_CUT: readonly IAutoMovieMotionHumanInterruptRow[] = [
  {
    window: { start: "relax", end: 1 },
    kind: "inertialize",
    entry: 0,
    keep: ["stanceFoot"],
  },
];
