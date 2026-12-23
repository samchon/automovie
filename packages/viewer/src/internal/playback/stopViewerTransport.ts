import type { IViewerTransportState } from "./IViewerTransportState";
import { closeViewerClock } from "./closeViewerClock";

/** Stop the clock and its sound, and supersede a pending start. */
export function stopViewerTransport(state: IViewerTransportState): void {
  ++state.generation;
  state.starting = false;
  state.sounding = false;
  state.clock.transport = { ...state.clock.transport, playing: false };
  closeViewerClock(state.clock);
  state.options.audio?.pause();
}
