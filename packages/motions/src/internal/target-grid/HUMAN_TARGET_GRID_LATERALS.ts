import type { IAutoMovieMotionHumanTargetGrid } from "@automovie/interface";

/**
 * The share of the half shoulder width each lateral name is, toward the
 * acting hand's side: `centre` on the midline
 * (`HUMAN_TARGET_DEFAULTS`), `inside` at 0.6 (`stopPalm`),
 * `shoulder` above the joint (`raiseHand`), `outside` at 1.5 (`wave`;
 * provisional, checked by the place verdict of the `everyday-gesture-wave`
 * captures across the body sweep).
 */
export const HUMAN_TARGET_GRID_LATERALS: Readonly<
  Record<IAutoMovieMotionHumanTargetGrid.Lateral, number>
> = {
  centre: 0,
  inside: 0.6,
  shoulder: 1,
  outside: 1.5,
};
