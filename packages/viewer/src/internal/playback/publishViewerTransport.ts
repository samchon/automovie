import type { IViewerTransportState } from "./IViewerTransportState";
import { describeViewerTransport } from "./describeViewerTransport";
import { publishViewerSnapshot } from "./publishViewerSnapshot";

/** Replace the snapshot and tell the listeners, when anything they read moved. */
export function publishViewerTransport(state: IViewerTransportState): void {
  publishViewerSnapshot(state, describeViewerTransport(state), "transport");
}
