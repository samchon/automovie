import type {
  IAutoMovieFrameHeld,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
} from "@automovie/interface";

/** A frame as it stands in the world at a moment. */
export function held(
  frame: IAutoMovieFrameReference,
  moment: IAutoMovieInstantReference,
): IAutoMovieFrameHeld {
  return { type: "held", frame, at: moment };
}
