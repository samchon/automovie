import type {
  IAutoMovieMotionHumanPartImmersed,
  IAutoMovieMotionHumanWater,
} from "@automovie/interface";

/**
 * Declares how water carries a body.
 *
 * Swim a surface stroke with `AutoMovieMotionHumanBase.swim`. Enter the water
 * with `AutoMovieMotionHumanFlight.arc`.
 */
export namespace AutoMovieMotionHumanWater {
  /**
   * Float, glide head first, make one stroke or come to a stop in water.
   *
   * @param props The water, the speed, the stroke or stop and the instants.
   * @returns The immersed motion, which no rigid contact supports.
   * @todo Waits for water that acts on a free body by its displaced weight and its
   *   drag. Then a speed, a stop, a stroke and fins carry the body along; today it
   *   takes the attitude of the float or the stroke at the surface and stays there.
   */
  export function immersed<Instant extends string>(
    props: IAutoMovieMotionHumanWater.IImmersed<Instant>,
  ): IAutoMovieMotionHumanPartImmersed<Instant> {
    return { type: "immersed", props };
  }
}
