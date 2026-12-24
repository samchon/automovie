import type { IAutoMovieFrameOffset, IAutoMovieVector3 } from "@automovie/interface";

/** A place in the world with the world's axes. */
export function worldAt({ x, y, z }: IAutoMovieVector3): IAutoMovieFrameOffset {
  return { type: "offset", from: { type: "world" }, by: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}
