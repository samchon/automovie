import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IViewerTransportState } from "./IViewerTransportState";
import type { ViewerClockChange } from "./ViewerClockChange";
import { admitViewerClock } from "./admitViewerClock";
import { assertViewerTransport } from "./assertViewerTransport";
import { clampViewerSecond } from "./clampViewerSecond";
import { failViewerTransport } from "./failViewerTransport";
import { moveViewerClock } from "./moveViewerClock";
import { placeViewerTransport } from "./placeViewerTransport";
import { playViewerTransport } from "./playViewerTransport";
import { publishViewerTransport } from "./publishViewerTransport";
import { tickViewerTransport } from "./tickViewerTransport";

/**
 * Change the clock's declaration and keep playing.
 *
 * A running clock first takes the second it has reached under the old
 * declaration, so a new rate continues from there without a jump. A second
 * outside a new interval moves to its nearest end. A sounding source starts
 * again under the new declaration.
 *
 * @param state The transport.
 * @param change Fields to replace.
 * @throws {Error} When the interval leaves the available range or the film
 *   clock refuses the declaration; the clock then stays as it was.
 */
export function setViewerTransport(
  state: IViewerTransportState,
  change: ViewerClockChange,
): void {
  assertViewerTransport(state);
  if (
    change.interval !== undefined &&
    (change.interval[0] < state.available.start ||
      change.interval[1] > state.available.end)
  )
    throw new Error(
      `Review interval must remain inside [${state.available.start},${state.available.end}]`,
    );
  admitViewerClock(state.clock, change);
  tickViewerTransport(state);
  const { placed, ...current }: IAutoMovieCompilerFilm.ITransport =
    state.clock.transport;
  const keepPlaced: boolean =
    placed !== undefined &&
    change.clock === undefined &&
    change.grid === undefined &&
    change.interval === undefined;
  const next: IAutoMovieCompilerFilm.ITransport = keepPlaced
    ? { ...current, ...change, placed }
    : { ...current, ...change };
  const second: number =
    change.interval === undefined
      ? next.second
      : clampViewerSecond(next.interval, next.second);
  if (second !== next.second) {
    try {
      placeViewerTransport(state, { second, side: undefined });
    } catch (error: unknown) {
      failViewerTransport(state, error);
      throw error;
    }
  }
  state.clock.transport = next;
  if (second !== next.second) moveViewerClock(state.clock, second, true);
  publishViewerTransport(state);
  // The start records its own refusal for the readers.
  if (state.sounding || state.starting)
    void playViewerTransport(state).catch((): void => {});
}
