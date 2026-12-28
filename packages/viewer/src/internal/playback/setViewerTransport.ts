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
  const snapshot: ViewerClockChange = snapshotViewerClockChange(change);
  if (
    snapshot.interval !== undefined &&
    (snapshot.interval[0] < state.available.start ||
      snapshot.interval[1] > state.available.end)
  )
    throw new Error(
      `Review interval must remain inside [${state.available.start},${state.available.end}]`,
    );
  const before: IAutoMovieCompilerFilm.ITransport = state.clock.transport;
  const validated: IAutoMovieCompilerFilm.ITransport = admitViewerClock(
    state.clock,
    snapshot,
  );
  tickViewerTransport(state);
  const next: IAutoMovieCompilerFilm.ITransport =
    state.clock.transport === before
      ? validated
      : admitViewerClock(state.clock, snapshot);
  const second: number =
    snapshot.interval === undefined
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

/** Snapshot declared change fields once into plain data before admission and tick. */
function snapshotViewerClockChange(
  change: ViewerClockChange,
): ViewerClockChange {
  const { clock, interval, grid, rate, mode }: ViewerClockChange = change;
  return {
    ...(clock !== undefined ? { clock } : {}),
    ...(interval !== undefined
      ? { interval: [interval[0], interval[1]] }
      : {}),
    ...(grid !== undefined ? { grid: grid === null ? null : snapshotGrid(grid) } : {}),
    ...(rate !== undefined ? { rate } : {}),
    ...(mode !== undefined ? { mode } : {}),
  };
}

/** Use the numerator and denominator from the same declared rate. */
function snapshotGrid({
  origin,
  rate,
}: NonNullable<ViewerClockChange["grid"]>): NonNullable<ViewerClockChange["grid"]> {
  return { origin, rate: { numerator: rate.numerator, denominator: rate.denominator } };
}
