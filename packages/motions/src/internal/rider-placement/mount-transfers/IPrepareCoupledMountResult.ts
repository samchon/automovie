import type { IAutoMovieMotionError, IAutoMovieValidation } from "@automovie/interface";

import type { IPrepareCoupledMountKey } from "./IPrepareCoupledMountKey";

/**
 * Whether the posed body meets the material requirements of the key.
 */
export type IPrepareCoupledMountResult = IAutoMovieValidation<
  IPrepareCoupledMountKey,
  IAutoMovieMotionError
>;
