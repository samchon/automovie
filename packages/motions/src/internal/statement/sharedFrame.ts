import type { IAutoMovieFrameReference } from "@automovie/interface";

/** Share a frame's authored variation while each use keeps its own observation time. */
export function sharedFrame(
  shared: string,
  frame: IAutoMovieFrameReference,
): IAutoMovieFrameReference {
  if (frame.shared !== undefined || frame.type === "world" || frame.type === "body" ||
      frame.type === "mass" || frame.type === "base") return frame;
  return { ...frame, shared };
}
