import { subscribeListener } from "../subscription/subscribeListener";
import type { IViewerTransportState } from "./IViewerTransportState";

/** Subscribe to transport state changes and return the unsubscribe callback. */
export function subscribeViewerTransport(
  state: IViewerTransportState,
  listener: () => void,
): () => void {
  return subscribeListener(state, listener);
}
