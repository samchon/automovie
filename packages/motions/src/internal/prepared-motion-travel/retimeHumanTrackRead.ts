import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import type { IHumanRetiming } from "../action-admission/IHumanRetiming";

/**
 * A posture's reader, read at the second it stands for.
 */
export function retimeHumanTrackRead(
  read: IAutoMovieMotionHumanPreparedPosture["read"],
  { offset, scale }: IHumanRetiming,
): IAutoMovieMotionHumanPreparedPosture["read"] {
  return (
    ...[t, projection, evaluation]: Parameters<typeof read>
  ): IAutoMovieMotionHumanPosture =>
    read((t - offset) / scale, projection, evaluation);
}
