import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieMotionHumanSustainedForceValue,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepare as humanForcePrepare } from "../../force-exchange/human-force/prepare";

/**
 * A force in film seconds: its window moved by the action's start and clipped
 * to the seconds the action plays, its rule read at the action's own second;
 * null when nothing of the window is played.
 */
export function film(
  force: IAutoMovieMotionHumanForceSustainedInput,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanSustainedForce | null {
  const start: number = Math.max(
    segment.entryTime,
    segment.offset + force.start,
  );
  const end: number = Math.min(segment.end, segment.offset + force.end);
  if (end < start) return null;
  const prepared: IAutoMovieMotionHumanForce = humanForcePrepare(force);
  if (prepared.kind !== "sustained") return null;
  const value: IAutoMovieMotionHumanSustainedForceValue = prepared.force;
  return {
    ...prepared,
    start: start,
    end: end,
    force:
      value.type === "constant"
        ? value
        : {
            type: "rule",
            read: (t: number): IAutoMovieVector3 =>
              value.read(t - segment.offset),
          },
  };
}
