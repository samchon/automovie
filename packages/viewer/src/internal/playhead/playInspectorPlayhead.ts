import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { moveViewerClock } from "../playback/moveViewerClock";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { publishInspectorPlayhead } from "./publishInspectorPlayhead";

/**
 * Play from the second shown, or from the interval's start when it lies at the
 * interval's end or outside it.
 */
export function playInspectorPlayhead(state: IInspectorPlayheadState): void {
  if (state.durationSeconds === 0) return;
  const { clock }: IInspectorPlayheadState = state;
  const { interval }: IAutoMovieCompilerFilm.ITransport = clock.transport;
  if (state.seconds < interval[0] || state.seconds >= interval[1]) {
    moveViewerClock(clock, interval[0], state.seconds !== interval[0]);
    state.seconds = interval[0];
  }
  clock.transport = { ...clock.transport, playing: true };
  publishInspectorPlayhead(state);
}
