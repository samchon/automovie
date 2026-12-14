import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPrepareMountHangHung } from "./IPrepareMountHangHung";

/**
 * The seated key and the irons' travels, or why they cannot be hung.
 */
export type IPrepareMountHangResult = IAutoMovieResult<IPrepareMountHangHung, IAutoMovieMotionError, null>;
