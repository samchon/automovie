import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { LEVEL } from "./LEVEL";
import { ORIGIN } from "./ORIGIN";

/** A frame beside another one, along the axes of that one. */
export function shifted(
  from: IAutoMovieFrameReference,
  shift?: IAutoMovieFrameOffset.IShift,
  rotation: IAutoMovieQuaternion = LEVEL,
): IAutoMovieFrameOffset {
  return {
    type: "offset",
    from,
    by: { position: ORIGIN, rotation },
    ...(shift === undefined ? {} : { shift }),
  };
}
