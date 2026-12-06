import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { pauseViewerTransport } from "./pauseViewerTransport";

/** Commit an exact second only after the producer places it. */
export function seekViewerTransport(
  state: IViewerTransportState,
  transport: IViewerTransportView,
  seconds: number,
): void {
  if (seconds < transport.available.start || seconds > transport.available.end)
    throw new Error(
      `Seek must remain inside [${transport.available.start},${transport.available.end}]`,
    );
  pauseViewerTransport(state, transport);
  try {
    state.options.place(seconds);
    transport.seconds = seconds;
    transport.error = null;
  } catch (error: unknown) {
    transport.error = error instanceof Error ? error.message : String(error);
    throw error;
  }
}
