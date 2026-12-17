import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IRecoveryPhotoBrownTerms } from "./IRecoveryPhotoBrownTerms";

/** Forward lens sample and intermediate terms for analytic derivatives. */
export interface IRecoveryPhotoLensSample {
  /** Projected position in original pixel-centre coordinates. */
  pixel: AutoMovieVector2Tuple;

  /** Distorted normalized horizontal coordinate. */
  u: number;

  /** Distorted normalized vertical coordinate. */
  v: number;

  /** Brown polynomial terms, absent for a corrected lens. */
  brown: IRecoveryPhotoBrownTerms | null;
}
