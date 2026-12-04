import type { IViewerTransportState } from "./IViewerTransportState";

/** Read the injected or browser clock in milliseconds. */
export function readViewerTransportClock(
  state: IViewerTransportState,
): number {
  return state.options.now?.() ?? performance.now();
}
