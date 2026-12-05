import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The drinking range on one posture's arm, read once: the hint `bounded`
 * gives, and whether a wrist's place leaves any reaching elbow inside the
 * range at all (`humanSwivelBoundAdmits`), which a drink's
 * search reads before fitting a candidate.
 */
export interface IHumanDrinkingSwivelRanged {
  /**
   * From the wrist's place and a hint, world metres, the hint in the range
   * (`bounded`).
   */
  hint: (
    point: IAutoMovieVector3,
    hint: IAutoMovieVector3,
  ) => IAutoMovieVector3;

  /**
   * Whether the wrist's place, world metres, leaves a reaching elbow in the
   * range.
   */
  admits: (point: IAutoMovieVector3) => boolean;
}
