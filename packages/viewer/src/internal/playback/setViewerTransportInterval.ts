import type { IViewerTransportState } from "./IViewerTransportState";
import { admitViewerClock } from "./admitViewerClock";
import { seekViewerTransport } from "./seekViewerTransport";
import { setViewerTransport } from "./setViewerTransport";

/**
 * Stop, place the start of a review interval and select it.
 *
 * @param state The transport.
 * @param start First second.
 * @param end Last second, after the start.
 * @throws {Error} When the interval is empty or leaves the available range,
 *   before anything stops.
 */
export function setViewerTransportInterval(
  state: IViewerTransportState,
  start: number,
  end: number,
): void {
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < state.available.start ||
    end > state.available.end
  )
    throw new Error(
      `Review interval must remain inside [${state.available.start},${state.available.end}]`,
    );
  admitViewerClock(state.clock, { interval: [start, end] });
  seekViewerTransport(state, start);
  setViewerTransport(state, { interval: [start, end] });
}
