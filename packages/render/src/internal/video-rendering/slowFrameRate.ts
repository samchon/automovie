import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { withFrameGrid } from "../encoded-timing/withFrameGrid";

/**
 * The rate that shows a source grid at a part of its speed: the product of two
 * exact ratios, so half of 24000/1001 is 12000/1001.
 */
export function slowFrameRate(fps: number, slowMotion: number): number {
  return withFrameGrid(fps, (_, film): number => {
    const rate: IAutoMovieProductionFrameRate = film.clock.rate(fps).value!;
    const speed: IAutoMovieProductionFrameRate | null =
      film.clock.rate(slowMotion).value;
    if (speed === null) throw new RangeError("Invalid playback speed");
    return (
      (rate.numerator * speed.numerator) /
      (rate.denominator * speed.denominator)
    );
  });
}
