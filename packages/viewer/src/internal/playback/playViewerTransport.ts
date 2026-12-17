import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { pauseViewerTransport } from "./pauseViewerTransport";
import { readViewerTransportClock } from "./readViewerTransportClock";
import { seekViewerTransport } from "./seekViewerTransport";

/** Start sound before anchoring the playback clock. */
export async function playViewerTransport(
  state: IViewerTransportState,
  transport: IViewerTransportView,
): Promise<void> {
  pauseViewerTransport(state, transport);
  if (
    transport.seconds < transport.interval.start ||
    transport.seconds >= transport.interval.end
  )
    seekViewerTransport(state, transport, transport.interval.start);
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
    pauseViewerTransport(state, transport);
    throw error;
  }
}
