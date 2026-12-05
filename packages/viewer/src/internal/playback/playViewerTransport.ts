import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";
import { readViewerTransportClock } from "./readViewerTransportClock";

/** Start sound before anchoring the playback clock. */
export async function playViewerTransport(
  state: IViewerTransportState,
  transport: AutoMovieViewerTransport,
): Promise<void> {
  transport.pause();
  if (transport.seconds < transport.interval.start || transport.seconds >= transport.interval.end)
    transport.seek(transport.interval.start);
  const generation: number = ++state.generation;
  transport.error = null;
  try {
    if (transport.sound && state.options.audio)
      await state.options.audio.play(transport.seconds, state.rate);
    if (generation !== state.generation) return;
    state.wall = readViewerTransportClock(state);
    state.origin = transport.seconds;
    transport.playing = true;
  } catch (error: unknown) {
    if (generation !== state.generation) return;
    transport.error = error instanceof Error ? error.message : String(error);
    transport.pause();
    throw error;
  }
}
