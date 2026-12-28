import type {
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { statelessFilmClock } from "../compiler-services/statelessFilmClock";

/**
 * The rate that shows a source grid at a part of its speed: the product of two
 * exact ratios, so half of 24000/1001 is 12000/1001.
 */
export function slowFrameRate(fps: number, slowMotion: number): number {
  const clock: IAutoMovieFilmFrameClock = statelessFilmClock();
  const rate: IAutoMovieProductionFrameRate | null = clock.rate(fps).value;
  if (rate === null) throw new RangeError("Invalid presentation rate");
  const speed: IAutoMovieProductionFrameRate | null =
    clock.rate(slowMotion).value;
  if (speed === null) throw new RangeError("Invalid playback speed");
  return (
    (rate.numerator * speed.numerator) /
    (rate.denominator * speed.denominator)
  );
}
