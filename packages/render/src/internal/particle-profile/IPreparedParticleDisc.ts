import type { IAutoMovieVector3 } from "@automovie/interface";

/** One prepared particle disc ready for camera-sight transmittance queries. */
export interface IPreparedParticleDisc {
  readonly across: IAutoMovieVector3;
  readonly along: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
  readonly center: IAutoMovieVector3;
  readonly opacity: number;
  readonly height: number;
  readonly boundRadiusSq: number;
}
