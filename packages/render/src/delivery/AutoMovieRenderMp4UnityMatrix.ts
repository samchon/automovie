import type { IAutoMovieProductionVideoProbe } from "@automovie/interface";

import { MP4_UNITY_MATRIX } from "../internal/encoded-media/MP4_UNITY_MATRIX";

/**
 * The ISO base media unity display matrix, in the file's own 16.16 and 2.30
 * fixed-point terms.
 *
 * A track that carries this matrix is displayed untransformed. The delivery
 * profile requires it and the splice admission checks it, and a transform that
 * differed between those two readings would let a rotated or scaled track pass
 * one gate and fail the other, so both read this.
 */
export const AutoMovieRenderMp4UnityMatrix: Readonly<
  IAutoMovieProductionVideoProbe["trackMatrix"]
> = MP4_UNITY_MATRIX;
