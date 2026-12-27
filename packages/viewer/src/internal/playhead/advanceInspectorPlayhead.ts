import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { readViewerClock } from "../playback/readViewerClock";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { pauseInspectorPlayhead } from "./pauseInspectorPlayhead";
import { publishInspectorPlayhead } from "./publishInspectorPlayhead";

/** Show the second the clock reaches after some wall time. */
export function advanceInspectorPlayhead(
  state: IInspectorPlayheadState,
  wallSeconds: number,
): void {
  if (wallSeconds < 0)
    throw new RangeError(
      `Wall seconds must be non-negative, got ${wallSeconds}.`,
    );
  const { clock }: IInspectorPlayheadState = state;
  if (!clock.transport.playing || wallSeconds === 0) return;
  let step: IAutoMovieCompilerFilm.IPlayback;
  try {
    step = readViewerClock(clock, wallSeconds);
  } catch (error: unknown) {
    pauseInspectorPlayhead(state);
    throw error;
  }
  clock.transport = step.next;
  state.seconds = step.second;
  if (step.wrapped) ++clock.jump;
  publishInspectorPlayhead(state);
}
