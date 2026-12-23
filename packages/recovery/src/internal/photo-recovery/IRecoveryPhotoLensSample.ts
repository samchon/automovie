import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** Forward lens sample of one ray. */
export interface IRecoveryPhotoLensSample {
  /** Projected position in original pixel-centre coordinates. */
  pixel: AutoMovieVector2Tuple;

  /** Distorted normalized horizontal coordinate. */
  u: number;

  /** Distorted normalized vertical coordinate. */
  v: number;
}
