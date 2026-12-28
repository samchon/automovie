import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IViewerTransportState } from "./IViewerTransportState";
import { failViewerTransport } from "./failViewerTransport";
import { placeViewerTransport } from "./placeViewerTransport";
import { publishViewerTransport } from "./publishViewerTransport";
import { readViewerClock } from "./readViewerClock";
import { readViewerTransportClock } from "./readViewerTransportClock";
import { stopViewerTransport } from "./stopViewerTransport";

/**
 * Place the second due now and move the clock's anchor there.
 *
 * The clock is committed only after the placement was accepted, so a refused
 * one leaves the second before it.
 *
 * @param state The transport.
 * @returns Whether a new second is displayed on return.
 * @throws {unknown} What the film clock or a synchronous producer refuses.
 */
export function tickViewerTransport(state: IViewerTransportState): boolean {
  const { clock }: IViewerTransportState = state;
  if (!clock.transport.playing) return false;
  const now: number = readViewerTransportClock(state);
  // A master sound may be scheduled to start a little later.
  if (now < state.anchor) return false;
  try {
    const step: IAutoMovieCompilerFilm.IPlayback = readViewerClock(
      clock,
      (now - state.anchor) / 1000,
    );
    const changed: boolean =
      (step.second !== state.requested.second ||
        step.side !== state.requested.side) &&
      placeViewerTransport(state, { second: step.second, side: step.side });
    clock.transport = step.next;
    state.anchor = now;
    if (step.wrapped) ++clock.jump;
    if (!step.next.playing) stopViewerTransport(state);
    publishViewerTransport(state);
    return changed;
  } catch (error: unknown) {
    failViewerTransport(state, error);
    throw error;
  }
}
