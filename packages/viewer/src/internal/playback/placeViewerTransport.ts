import type { IViewerTransportPlacement } from "./IViewerTransportPlacement";
import type { IViewerTransportState } from "./IViewerTransportState";
import { failViewerTransport } from "./failViewerTransport";
import { publishViewerTransport } from "./publishViewerTransport";

/**
 * Ask the producer for one second.
 *
 * A producer that returns a promise has at most one placement pending. A
 * second wanted meanwhile waits, and only the newest one is placed when the
 * pending one settles, so a slow producer drops the seconds between.
 *
 * @param state The transport.
 * @param placement The second and its side.
 * @returns Whether the second is displayed on return.
 * @throws {unknown} What a synchronous producer throws; nothing is displayed.
 */
export function placeViewerTransport(
  state: IViewerTransportState,
  placement: IViewerTransportPlacement,
): boolean {
  if (state.pending) {
    state.requested = placement;
    return false;
  }
  const placing: unknown = state.options.place(
    placement.second,
    placement.side,
  );
  state.requested = placement;
  if (!(placing instanceof Promise)) {
    state.displayed = placement;
    return true;
  }
  state.pending = true;
  let settled: boolean = false;
  placing
    .then((): void => {
      settled = true;
      state.pending = false;
      if (state.disposed) return;
      state.displayed = placement;
      if (state.requested !== placement)
        placeViewerTransport(state, state.requested);
      publishViewerTransport(state);
    })
    .catch((error: unknown): void => {
      // Once this placement has settled, only the newer one can be pending.
      if (!settled) state.pending = false;
      if (!state.disposed) failViewerTransport(state, error);
    });
  return false;
}
