import type { IAutoMovieMotionError, IAutoMovieValidation } from "@automovie/interface";

import type { IPrepareMountHangHung } from "./IPrepareMountHangHung";

/**
 * The seated key and the irons' travels, or why they cannot be hung.
 */
export type IPrepareMountHangResult = IAutoMovieValidation<
  IPrepareMountHangHung,
  IAutoMovieMotionError
>;
