import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";
import { assertViewerTransport } from "./assertViewerTransport";
import { clampViewerSecond } from "./clampViewerSecond";
import { failViewerTransport } from "./failViewerTransport";
import { moveViewerClock } from "./moveViewerClock";
import { placeViewerTransport } from "./placeViewerTransport";
import { publishViewerTransport } from "./publishViewerTransport";
import { stopViewerTransport } from "./stopViewerTransport";

/**
 * Stop and place the second of the available range nearest to the wanted one.
 * The cursor moves only when a synchronous producer placed it.
 *
 * @param state The transport.
 * @param seconds Wanted second.
 * @throws {unknown} What a synchronous producer throws.
 */
export function seekViewerTransport(
  state: IViewerTransportState,
  seconds: number,
): void {
  assertViewerTransport(state);
  const { start, end }: Readonly<AutoMovieViewerTransport.IRange> =
    state.available;
  const second: number = clampViewerSecond([start, end], seconds);
  if (state.held !== null) state.held.playing = false;
  stopViewerTransport(state);
  const moved: boolean = second !== state.requested.second;
  try {
    placeViewerTransport(state, { second, side: undefined });
  } catch (error: unknown) {
    failViewerTransport(state, error);
    throw error;
  }
  moveViewerClock(state.clock, second, moved);
  state.error = null;
  publishViewerTransport(state);
}
