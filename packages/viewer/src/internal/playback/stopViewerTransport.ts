import { AutoMovieRenderSceneRenderMode } from "@automovie/render";

import type { IViewerTransportState } from "./IViewerTransportState";
import { closeViewerClock } from "./closeViewerClock";
import { publishViewerTransport } from "./publishViewerTransport";

/**
 * Stop the clock and its sound, and supersede a pending start.
 *
 * The clock stands even when the sound cannot be silenced. That refusal ends the
 * caller's action, so the readers are told here that the clock stopped.
 *
 * @throws {unknown} What the sound source refuses.
 */
export function stopViewerTransport(state: IViewerTransportState): void {
  ++state.generation;
  state.starting = false;
  state.sounding = false;
  state.clock.transport = { ...state.clock.transport, playing: false };
  closeViewerClock(state.clock);
  try {
    state.options.audio?.pause();
  } catch (error: unknown) {
    AutoMovieRenderSceneRenderMode.restoreState(
      [(): void => publishViewerTransport(state)],
      { error },
    );
  }
}
