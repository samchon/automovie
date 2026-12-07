import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { pauseViewerTransport } from "./pauseViewerTransport";

/** Apply a supported review speed after pausing playback. */
export function setViewerTransportSpeed(
  state: IViewerTransportState,
  transport: IViewerTransportView,
  value: number,
): void {
  if (!(state.options.speeds ?? [0.25, 0.5, 1]).includes(value))
    throw new Error(`Unsupported review speed ${value}`);
  pauseViewerTransport(state, transport);
  state.rate = value;
}
