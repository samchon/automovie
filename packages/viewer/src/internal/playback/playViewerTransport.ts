import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IViewerTransportState } from "./IViewerTransportState";
import { assertViewerTransport } from "./assertViewerTransport";
import { failViewerTransport } from "./failViewerTransport";
import { publishViewerTransport } from "./publishViewerTransport";
import { readViewerTransportClock } from "./readViewerTransportClock";
import { seekViewerTransport } from "./seekViewerTransport";
import { stopViewerTransport } from "./stopViewerTransport";

/**
 * Start sound, then anchor the clock at the cursor. A cursor outside the
 * interval or at its end starts again at the interval's start. During a freeze
 * the start waits for its last release.
 *
 * @param state The transport.
 * @throws {unknown} What the sound source or the producer refuses, unless a
 *   later action superseded the start.
 */
export async function playViewerTransport(
  state: IViewerTransportState,
): Promise<void> {
  assertViewerTransport(state);
  if (state.held !== null) {
    state.held.playing = true;
    return;
  }
  stopViewerTransport(state);
  const { interval, second }: IAutoMovieCompilerFilm.ITransport =
    state.clock.transport;
  if (second < interval[0] || second >= interval[1])
    seekViewerTransport(state, interval[0]);
  const generation: number = ++state.generation;
  state.starting = true;
  state.error = null;
  try {
    if (state.sound && state.options.audio !== undefined) {
      const { transport }: IViewerTransportState["clock"] = state.clock;
      await state.options.audio.play(
        transport.second,
        transport.rate,
        transport.mode === "loop"
          ? { start: transport.interval[0], end: transport.interval[1] }
          : undefined,
      );
      if (generation !== state.generation) return;
      state.sounding = true;
    }
    state.starting = false;
    // A master sound source counts from its own start, also when it started
    // before this continuation ran.
    state.anchor =
      state.sounding && state.options.audio?.elapsed !== undefined
        ? 0
        : readViewerTransportClock(state);
    state.clock.transport = { ...state.clock.transport, playing: true };
    publishViewerTransport(state);
  } catch (error: unknown) {
    if (generation !== state.generation) return;
    failViewerTransport(state, error);
    throw error;
  }
}
