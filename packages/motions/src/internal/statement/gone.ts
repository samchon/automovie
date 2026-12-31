import type {
  IAutoMovieFrameAligned,
  IAutoMovieFrameCarried,
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";

/**
 * A frame that has gone so far along the axes of another one and keeps its own attitude.
 *
 * A foot, a hoof or the bucket of a machine may lean as it stands, so its own axes do not say
 * where ahead and up are. Those of the body that it belongs to do.
 *
 * Only the way is stated in {@link gone.axes}, so a cycle that shifts in them moves the way from
 * pass to pass and nothing else.
 *
 * @param stood The moment at which the axes are read. They are read as they turn when absent.
 */
export function gone(
  frame: IAutoMovieFrameReference,
  by: IAutoMovieFrameOffset.IShift,
  along: IAutoMovieFrameReference,
  stood?: IAutoMovieInstantReference,
): IAutoMovieFrameCarried {
  const way: IAutoMovieFrameReference = AutoMovieMotionFrame.beside(gone.axes(along), by);
  return {
    type: "carried",
    frame,
    from: { type: "world" },
    to: {
      type: "aligned",
      place: stood === undefined ? way : AutoMovieMotionFrame.held(way, stood),
      attitude: { type: "world" },
    },
  };
}
export namespace gone {
  /** Axes that look as a frame does and lie at the origin of the scene. */
  export function axes(
    along: IAutoMovieFrameReference,
  ): IAutoMovieFrameAligned {
    return { type: "aligned", place: { type: "world" }, attitude: along };
  }
}
