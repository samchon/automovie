import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { moveViewerClock } from "../playback/moveViewerClock";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { publishInspectorPlayhead } from "./publishInspectorPlayhead";

/**
 * Fit the clock to a newly available duration. The part of the played interval
 * inside it stays, and the whole duration plays when nothing of it does.
 */
export function setInspectorPlayheadDuration(
  state: IInspectorPlayheadState,
  durationSeconds: number,
): void {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0)
    throw new Error(
      `Inspector duration ${durationSeconds} is not a positive number of seconds`,
    );
  const { clock }: IInspectorPlayheadState = state;
  const [start, end]: IAutoMovieCompilerFilm.ITransport["interval"] =
    clock.transport.interval;
  // An interval that ended with the last subject ends with this one.
  const whole: boolean = end === state.durationSeconds || end > durationSeconds;
  clock.transport = {
    ...clock.transport,
    interval:
      start < durationSeconds
        ? [start, whole ? durationSeconds : end]
        : [0, durationSeconds],
  };
  state.durationSeconds = durationSeconds;
  if (state.seconds > durationSeconds) {
    moveViewerClock(clock, durationSeconds, false);
    state.seconds = durationSeconds;
  }
  publishInspectorPlayhead(state);
}
