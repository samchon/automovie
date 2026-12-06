import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadPreparedLimbFrame } from "../prepareReadPreparedLimbFrame";

export function prepareAuthoredPivotPoint(
  track: IAutoMovieMotionHumanPreparedLimb,
): (t: number) => IAutoMovieVector3 {
  const read: ReturnType<typeof prepareReadPreparedLimbFrame> =
    prepareReadPreparedLimbFrame(track);
  return (t: number): IAutoMovieVector3 => read(t).position;
}
