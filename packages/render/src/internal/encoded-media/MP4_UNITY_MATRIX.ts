import type { IAutoMovieProductionVideoProbe } from "@automovie/interface";

/**
 * The ISO base media unity display matrix, in the file's own 16.16 and 2.30
 * fixed-point terms, which the delivery profile and the splice admission both
 * read.
 */
export const MP4_UNITY_MATRIX: Readonly<
  IAutoMovieProductionVideoProbe["trackMatrix"]
> = [65_536, 0, 0, 0, 65_536, 0, 0, 0, 1_073_741_824];
