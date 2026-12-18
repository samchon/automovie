import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { resolveCustodyKeyPose } from "../../prop-custody/resolveCustodyKeyPose";
import type { IShareKey } from "./IShareKey";

/**
 * Resolve the authored keys before reading frames or fitting arms: each key's
 * second, and its pose in the path's frame, a place stated from another frame
 * read as the action is entered (`resolveCustodyKeyPose`).
 */
export function pathKeys<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IShare<Instant>,
): IAutoMovieResult<readonly IShareKey[], IAutoMovieMotionError, null> {
  const { offset } = context;
  const keys: IShareKey[] = [];
  const warnings: IAutoMovieResult<unknown, IAutoMovieMotionError, null>[] = [];
  if (props.path.length === 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "path",
      value: 0,
      reason: "the shared prop has no path pose",
      fix: "give its pose at one instant at least",
    }, offset);
  for (const [i, { time, pose }] of props.path.entries()) {
    const seconds: number = props.phases.time(time);
    if (
      seconds < 0 ||
      seconds > props.phases.end ||
      (i > 0 && seconds <= keys[i - 1]!.time)
    )
      return withContactWarnings(refuseHumanMotion({
        kind: "parameter",
        axis: `path[${i}].time`,
        value: seconds,
        reason: "each path key must follow the previous one inside the action",
        fix: "give one key per instant in clock order",
      }, offset + seconds), ...warnings);
    const placed = resolveCustodyKeyPose(context, props.frame, props.prop, pose);
    if (!placed.success) return withContactWarnings(placed, ...warnings);
    warnings.push(placed);
    keys.push({ time: seconds, pose: placed.value });
  }
  return withContactWarnings({ success: true, value: keys }, ...warnings);
}
