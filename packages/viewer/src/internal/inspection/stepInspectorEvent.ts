import type { IAutoMovieActionEvent } from "@automovie/interface";

import { readInspectorEventTime } from "./readInspectorEventTime";

/**
 * The second of the nearest event before or after the one shown, or null when
 * none is left that way. Events shown at one frame count as one stop, so a step
 * always changes the picture.
 */
export function stepInspectorEvent(
  props: IStepInspectorEventProps,
): number | null {
  const { events, direction, seconds, durationSeconds, fps }: IStepInspectorEventProps =
    props;
  let found: number | null = null;
  for (const event of events) {
    const at: number = readInspectorEventTime(event.seconds, durationSeconds, fps);
    if (
      direction * (at - seconds) > 0 &&
      (found === null || direction * (found - at) > 0)
    )
      found = at;
  }
  return found;
}

interface IStepInspectorEventProps {
  /** The events to stop at, in any order. */
  events: readonly IAutoMovieActionEvent[];

  /** Minus one for the previous event, one for the next. */
  direction: -1 | 1;

  /** The second shown now. */
  seconds: number;

  /** The subject's duration in seconds. */
  durationSeconds: number;

  /** The subject's frame rate, or null before a subject is ready. */
  fps: number | null;
}
