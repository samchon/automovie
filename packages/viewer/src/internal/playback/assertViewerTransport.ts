import type { IViewerTransportState } from "./IViewerTransportState";

/** Refuse an action on a disposed transport. */
export function assertViewerTransport(state: IViewerTransportState): void {
  if (state.disposed) throw new Error("The viewer transport is disposed.");
}
