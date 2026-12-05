import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";

/** Apply a supported review speed after pausing playback. */
export function setViewerTransportSpeed(
  state: IViewerTransportState,
  transport: AutoMovieViewerTransport,
  value: number,
): void {
  if (!(state.options.speeds ?? [0.25, 0.5, 1]).includes(value))
    throw new Error(`Unsupported review speed ${value}`);
  transport.pause();
  state.rate = value;
}
