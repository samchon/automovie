import type { IAutoMovieVector3 } from "@automovie/interface";

/** Point-specific mean and distance along the wind, with shared gust data. */
export interface IWindSpectrum {
  mean: IAutoMovieVector3;
  along: number;
  /** Repeated amplitude, radians/metre, radians/second, phase at the origin. */
  harmonics: ArrayLike<number>;
}
