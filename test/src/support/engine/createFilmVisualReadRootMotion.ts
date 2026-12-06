import type { IAutoMovieMotion } from "@automovie/interface";

import { createFilmVisualReadTransform } from "./createFilmVisualReadTransform";
import { keyframe } from "./keyframe";
import { makeMotion } from "./makeMotion";
import { makePose } from "../../features/internal/makePose";

/** Build the existing stationary actor root at its authored world coordinates. */
export function createFilmVisualReadRootMotion(
  id: string,
  x: number,
  y: number,
  z: number,
): IAutoMovieMotion {
  return {
    ...makeMotion(
      [
        keyframe(0, makePose([], createFilmVisualReadTransform(x, y, z))),
        keyframe(1, makePose([], createFilmVisualReadTransform(x, y, z))),
      ],
      1,
    ),
    id,
  };
}
