import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/*
 * The Roman ride's stance.
 */
export namespace humanRomanStance {
  /*
   * The seats' spacing the legs can stand across: at least the hips' own width,
   * at most both legs spread 30 degrees from the vertical beside it.
   * Parameter measure: The body's legs and hips.
   * Returns: The least and the greatest spacing, metres.
   */
  export function span(
    measure: Pick<IAutoMovieBodyMeasure, "thigh" | "shank" | "hipHalfWidth">,
  ): readonly [narrowest: number, widest: number] {
    return [
      2 * measure.hipHalfWidth,
      2 * (measure.thigh + measure.shank) * Math.sin(Math.PI / 6) +
        2 * measure.hipHalfWidth,
    ];
  }
}
