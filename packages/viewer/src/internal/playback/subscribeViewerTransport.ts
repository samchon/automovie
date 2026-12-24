import type { IViewerTransportState } from "./IViewerTransportState";

/** Register a listener until the returned release is called. */
export function subscribeViewerTransport(
  state: IViewerTransportState,
  listener: () => void,
): () => void {
  state.listeners.add(listener);
  return (): void => {
    state.listeners.delete(listener);
  };
}
