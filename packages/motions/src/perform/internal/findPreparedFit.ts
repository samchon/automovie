import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedFits,
} from "@automovie/interface";

/*
 * A limb's fit stretch at a second: the last that has begun, else its first;
 * none for a limb with none.
 */
export function findPreparedFit(
  fits: IAutoMovieMotionHumanPreparedFits,
  limb: AutoMovieHumanLimb,
  seconds: number,
): IAutoMovieMotionHumanPreparedFits.ILimb | undefined {
  return fits.limbs.reduce<IAutoMovieMotionHumanPreparedFits.ILimb | undefined>(
    (
      found: IAutoMovieMotionHumanPreparedFits.ILimb | undefined,
      fit: IAutoMovieMotionHumanPreparedFits.ILimb,
    ): IAutoMovieMotionHumanPreparedFits.ILimb | undefined =>
      fit.limb === limb && (found === undefined || fit.from <= seconds)
        ? fit
        : found,
    undefined,
  );
}
