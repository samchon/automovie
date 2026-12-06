import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";

/** Cancel a pending start and stop the current sound. */
export function pauseViewerTransport(
  state: IViewerTransportState,
  transport: IViewerTransportView,
): void {
  state.generation++;
  transport.playing = false;
  state.options.audio?.pause();
}
