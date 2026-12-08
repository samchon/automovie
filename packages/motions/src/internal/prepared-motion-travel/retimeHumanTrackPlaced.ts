import type {
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanRetiming } from "../action-admission/IHumanRetiming";

/**
 * What a posture writes over the pose displayed, at the second it stands for.
 */
export function retimeHumanTrackPlaced(
  { placed }: IAutoMovieMotionHumanPreparedPosture,
  { offset, scale }: IHumanRetiming,
): Pick<IAutoMovieMotionHumanPreparedPosture, "placed"> {
  return placed === undefined
    ? {}
    : {
        placed: (t: number, pose: IAutoMoviePose): IAutoMoviePose | undefined =>
          placed((t - offset) / scale, pose),
      };
}
