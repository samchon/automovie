import type { IViewerTransportState } from "./IViewerTransportState";
import { stopViewerTransport } from "./stopViewerTransport";

/** Stop for good: silence the sound, drop a pending placement and the readers. */
export function disposeViewerTransport(state: IViewerTransportState): void {
  if (state.disposed) return;
  state.disposed = true;
  state.listeners.clear();
  try {
    stopViewerTransport(state);
  } finally {
    state.options.audio?.dispose?.();
  }
}
