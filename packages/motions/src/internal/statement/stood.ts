import type {
  AutoMovieResolvedNumbers,
  IAutoMovieInstantNamed,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

import type { IAutoMovieMotionPose } from "../../primitives/act/IAutoMovieMotionPose";
import type { StatementDraft } from "./StatementDraft";
import { based } from "./based";
import { posed } from "./posed";

/**
 * How a body stands at a meeting, beside its bearings. Where the interval leads to the
 * meeting, root and frames set out at its begin too.
 *
 * @param interval When its base counts, which ends at the meeting or lasts from there on.
 * @param tag Ending of the ids, where one act states several poses.
 */
export function stood(
  interval: IAutoMovieStagingInterval,
  moment: AutoMovieResolvedNumbers<IAutoMovieInstantNamed>,
  pose: IAutoMovieMotionPose,
  tag: string = "",
): readonly StatementDraft[] {
  const { from } = interval;
  const stands: boolean = from.type === "instant" && from.id === moment.id;
  return [
    ...based(interval, moment, pose.joints, tag),
    ...posed(moment, pose, tag, stands ? undefined : from),
  ];
}
