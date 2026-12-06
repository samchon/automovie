import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadPreparedVector } from "../prepareReadPreparedVector";
import { prepareAuthoredPivotPoint } from "./prepareAuthoredPivotPoint";
import type { IAuthoredLimbPoint } from "./IAuthoredLimbPoint";

/** Keep the diagnostic's reference on the same wrist frame as playback. */
export function authoredLimbPoint(
  track: IAutoMovieMotionHumanPreparedLimb,
): IAuthoredLimbPoint {
  const point: (t: number) => IAutoMovieVector3 =
    track.pivot === undefined
      ? prepareReadPreparedVector(track.position)
      : prepareAuthoredPivotPoint(track);
  return { start: track.start, end: track.end, point };
}
