import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";

/** Cancel a pending start and stop the current sound. */
export function pauseViewerTransport(
  state: IViewerTransportState,
  transport: AutoMovieViewerTransport,
): void {
  state.generation++;
  transport.playing = false;
  state.options.audio?.pause();
}
