import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IOverlayPath } from "./IOverlayPath";

/** Apply a read's selected, already bound writers in their placement order. */
export function writeOverlays(
  path: IOverlayPath | undefined,
  t: number,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  return path === undefined
    ? posture
    : path.write(t, writeOverlays(path.previous, t, posture));
}
