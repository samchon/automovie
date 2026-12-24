import type { IViewerTransportState } from "./IViewerTransportState";
import { publishViewerTransport } from "./publishViewerTransport";
import { stopViewerTransport } from "./stopViewerTransport";

/**
 * Stop on a refusal and keep the last displayed second, with the message for
 * the readers.
 */
export function failViewerTransport(
  state: IViewerTransportState,
  error: unknown,
): void {
  stopViewerTransport(state);
  state.requested = state.displayed;
  state.error = error instanceof Error ? error.message : String(error);
  publishViewerTransport(state);
}
