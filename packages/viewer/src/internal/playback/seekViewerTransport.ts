import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";

/** Commit an exact second only after the producer places it. */
export function seekViewerTransport(
  state: IViewerTransportState,
  transport: AutoMovieViewerTransport,
  seconds: number,
): void {
  if (seconds < transport.available.start || seconds > transport.available.end)
    throw new Error(
      `Seek must remain inside [${transport.available.start},${transport.available.end}]`,
    );
  transport.pause();
  try {
    state.options.place(seconds);
    transport.seconds = seconds;
    transport.error = null;
  } catch (error: unknown) {
    transport.error = error instanceof Error ? error.message : String(error);
    throw error;
  }
}
