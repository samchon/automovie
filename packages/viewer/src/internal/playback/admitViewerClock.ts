import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IViewerClock } from "./IViewerClock";
import type { ViewerClockChange } from "./ViewerClockChange";
import { closeViewerClock } from "./closeViewerClock";
import { readViewerClock } from "./readViewerClock";

/**
 * The declaration a change gives, once the film clock admits it. The film
 * clock alone decides which intervals, grids and rates can play.
 *
 * @param clock Clock the change starts from; it stays as it is.
 * @param change Fields to replace.
 * @returns The changed declaration at the same cursor.
 * @throws {Error} With the film clock's findings as its cause.
 */
export function admitViewerClock(
  clock: IViewerClock,
  change: ViewerClockChange,
): IAutoMovieCompilerFilm.ITransport {
  const { placed, ...kept }: IAutoMovieCompilerFilm.ITransport =
    clock.transport;
  const changed: IAutoMovieCompilerFilm.ITransport = { ...kept, ...change };
  if (!Number.isFinite(changed.rate) || changed.rate <= 0)
    throw new RangeError(
      `The transport cannot advance: playback rate must be finite and positive, got ${changed.rate}.`,
    );
  if (
    !Number.isFinite(changed.interval[0]) ||
    !Number.isFinite(changed.interval[1]) ||
    changed.interval[1] <= changed.interval[0]
  )
    throw new RangeError(
      `The transport cannot advance: playback interval must have finite ordered bounds, got [${changed.interval[0]}, ${changed.interval[1]}].`,
    );
  if (
    changed.grid !== null &&
    (!Number.isFinite(changed.grid.origin) ||
      !Number.isFinite(changed.grid.rate.numerator) ||
      !Number.isFinite(changed.grid.rate.denominator) ||
      changed.grid.rate.numerator <= 0 ||
      changed.grid.rate.denominator <= 0)
  )
    throw new RangeError(
      `The transport cannot advance: playback grid must have a finite origin and positive rate, got ${changed.grid.rate.numerator}/${changed.grid.rate.denominator} at ${changed.grid.origin}.`,
    );
  const probe: IViewerClock = {
    transport: { ...changed, second: changed.interval[0], playing: false },
    jump: 0,
  };
  try {
    readViewerClock(probe, 0);
  } finally {
    closeViewerClock(probe);
  }
  // A placement belongs to the domain, grid and interval it was made in.
  return placed === undefined ||
    change.clock !== undefined ||
    change.grid !== undefined ||
    change.interval !== undefined
    ? changed
    : { ...changed, placed };
}
