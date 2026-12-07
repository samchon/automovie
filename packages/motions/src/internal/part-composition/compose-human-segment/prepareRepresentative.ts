import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { ISegment } from "./ISegment";
import { isPosture } from "./isPosture";
import { prepareStillTrackEnd } from "./prepareStillTrackEnd";

/**
 * The earliest film second before a given one whose shown pose is the given
 * one's, where the pose holds still between them: the end of the action when the
 * second lies past it, or the start of its still window when it lies inside
 * one; the second itself elsewhere. Nothing but the action may move the pose
 * there: no layer, overlay, hold or stop, and its transition has decayed.
 *
 * Parameter alone: Whether no layer, overlay, hold or stop of the person can
 * move the pose.
 */
export function prepareRepresentative(
  alone: boolean,
  segment: Pick<ISegment, "offset" | "entryTime" | "anchors"> & {
    transition:
      | Pick<
          IAutoMovieMotionHumanSegment.ITransition,
          "kind" | "cut" | "duration"
        >
      | undefined;
    motion: Pick<IAutoMovieMotionHumanPrepared, "tracks" | "end" | "limits">;
  },
  motion: Pick<IAutoMovieMotionHumanPrepared, "tracks" | "inputs">,
): (t: number) => number {
  const { offset: start, transition } = segment;
  const { end: duration } = segment.motion;
  if (!alone) return (t: number): number => t;
  const posture: IAutoMovieMotionHumanPreparedPosture | undefined =
    segment.motion.tracks.find(isPosture);
  const window: IAutoMovieMotionHumanPreparedPosture["still"] = posture?.still;
  // The least film second whose local second reaches the target.
  function least(target: number): number {
    let time: number = start + target;
    while (time - start < target)
      time += Number.EPSILON * Math.max(1, Math.abs(time));
    return time;
  }
  const opened: number = window === undefined ? Infinity : least(window.start);
  const ended: number = least(duration);
  const entered: number = segment.entryTime;
  const settled: number =
    transition === undefined || transition.kind === "redirect"
      ? -Infinity
      : transition.cut + transition.duration;
  const constantFrom: number = Math.max(entered, settled);
  const constantOnly: boolean =
    posture === undefined &&
    motion.inputs.length === 0 &&
    segment.motion.limits.length === 0 &&
    segment.anchors === undefined &&
    motion.tracks.some((track): boolean => track.type !== "prop") &&
    motion.tracks.every((track): boolean => {
      if (track.type === "prop") return true;
      if (
        track.start > constantFrom ||
        track.end < ended ||
        track.weight !== undefined ||
        track.mask !== undefined ||
        track.source !== undefined
      )
        return false;
      if (track.type === "root")
        return (
          track.input === undefined &&
          track.position.degree === 0 &&
          track.position.times.length === 1 &&
          track.rotation.degree === 0 &&
          track.rotation.times.length === 1
        );
      if (track.type === "joint")
        return track.angles.degree === 0 && track.angles.times.length === 1;
      return false;
    });
  const heldEnd: number =
    window === undefined ||
    opened < constantFrom ||
    segment.motion.limits.length !== 0 ||
    segment.anchors !== undefined
      ? opened
      : prepareStillTrackEnd(
          motion,
          opened,
          Math.min(ended, start + window.end),
        );
  return (t: number): number => {
    if (constantOnly && constantFrom < t) return constantFrom;
    const local: number = t - start;
    const time: number =
      window !== undefined &&
      opened <= t &&
      t < heldEnd &&
      local < window.end
        ? opened
        : local > duration
          ? ended
          : t;
    return time < t && entered <= time && settled <= time ? time : t;
  };
}
