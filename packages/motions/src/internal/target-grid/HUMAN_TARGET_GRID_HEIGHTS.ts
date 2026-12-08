import type { IAutoMovieMotionHumanTargetGrid } from "@automovie/interface";

/*
 * The places of the air around a performer by name: the heights, lateral
 * offsets and distances a law states a hand's place with, the three rungs of a
 * place (a name, a nudged or in-between name, an explicit share record), the
 * share record each resolves to on a body (`place`, the
 * `AutoMovieMotionHumanTarget.IDefault` that `AutoMovieMotionHumanTarget`'s
 * `fallback` and `resolve` take), and the names a world point falls in
 * (`nearest`).
 */

/**
 * Every height, lowest first: the order `nearest` breaks a tie by and a nudge
 * names a neighbour from, and the list
 * IAutoMovieMotionHumanTargetGrid.Height is read from.
 */
export const HUMAN_TARGET_GRID_HEIGHTS = [
  "floor",
  "knee",
  "hip",
  "waist",
  "chest",
  "shoulder",
  "neck",
  "eye",
  "crown",
  "overhead",
] as const satisfies readonly NonNullable<IAutoMovieMotionHumanTargetGrid.Height>[];
