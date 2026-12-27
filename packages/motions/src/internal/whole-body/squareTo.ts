import type {
  IAutoMovieStagingRotation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LEVEL } from "../statement/LEVEL";

/** Point local +Z ahead and local +Y as near to up as the forward direction allows. */
export function squareTo(
  ahead: IAutoMovieVector3,
  up: IAutoMovieVector3,
  reflect?: IAutoMovieStagingRotation.IAlignment["reflect"],
): IAutoMovieStagingRotation {
  return {
    ...LEVEL,
    align: { ahead, up, ...(reflect === undefined ? {} : { reflect }) },
  };
}
