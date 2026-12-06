import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { seekViewerTransport } from "./seekViewerTransport";

/** Commit new bounds after placing their start. */
export function setViewerTransportInterval(
  state: IViewerTransportState,
  transport: IViewerTransportView,
  start: number,
  end: number,
): void {
  if (
    start < transport.available.start ||
    end > transport.available.end ||
    end <= start
  )
    throw new Error(
      `Review interval must remain inside [${transport.available.start},${transport.available.end}]`,
    );
  seekViewerTransport(state, transport, start);
  transport.interval = { start, end };
}
