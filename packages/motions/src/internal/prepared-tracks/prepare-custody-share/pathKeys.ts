import type { IAutoMovieMotionHumanCustody } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IShareKey } from "./IShareKey";

/** Resolve authored key times before reading frames or fitting arms. */
export function pathKeys<Instant extends string>(
  props: IAutoMovieMotionHumanCustody.IShare<Instant>,
): readonly IShareKey[] {
  const keys: IShareKey[] = [];
  if (props.path.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "path",
      value: 0,
      reason: "the shared prop has no path pose",
      fix: "give its pose at one instant at least",
    });
  for (const [i, { time, pose }] of props.path.entries()) {
    const seconds: number = props.phases.time(time);
    if (
      seconds < 0 ||
      seconds > props.phases.end ||
      (i > 0 && seconds <= keys[i - 1]!.time)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `path[${i}].time`,
        value: seconds,
        reason: "each path key must follow the previous one inside the action",
        fix: "give one key per instant in clock order",
      });
    keys.push({ time: seconds, pose });
  }
  return keys;
}
