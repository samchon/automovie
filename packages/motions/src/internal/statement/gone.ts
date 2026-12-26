import type { IAutoMovieFrameCarried, IAutoMovieFrameOffset, IAutoMovieFrameReference } from "@automovie/interface";

import { shifted } from "./shifted";

/**
 * A frame that has gone so far along the axes of another one and keeps its own attitude.
 *
 * A foot, a hoof or the bucket of a machine may lean as it stands, so its own axes do not say
 * where ahead and up are. Those of the body that it belongs to do.
 */
export function gone(frame: IAutoMovieFrameReference, by: IAutoMovieFrameOffset.IShift, along: IAutoMovieFrameReference): IAutoMovieFrameCarried {
  return { type: "carried", frame, from: along, to: shifted(along, by) };
}
