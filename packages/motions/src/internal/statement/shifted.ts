import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieStagingRotation,
} from "@automovie/interface";

import { LEVEL } from "./LEVEL";
import { ORIGIN } from "./ORIGIN";

/** A frame beside another one, along the axes of that one. */
export function shifted(
  from: IAutoMovieFrameReference,
  shift?: IAutoMovieFrameOffset.IShift,
  rotation: IAutoMovieStagingRotation = LEVEL,
): IAutoMovieFrameOffset {
  return {
    type: "offset",
    from,
    by: { position: ORIGIN, rotation },
    ...(shift === undefined ? {} : { shift }),
  };
}
