import type { IViewerTransportState } from "./IViewerTransportState";
import { publishViewerTransport } from "./publishViewerTransport";
import { stopViewerTransport } from "./stopViewerTransport";

/** Stop playback where it stands, also after a freeze is released. */
export function pauseViewerTransport(state: IViewerTransportState): void {
  if (state.held !== null) state.held.playing = false;
  stopViewerTransport(state);
  publishViewerTransport(state);
}
