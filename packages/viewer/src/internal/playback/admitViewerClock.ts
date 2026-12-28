import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IViewerClock } from "./IViewerClock";
import type { ViewerClockChange } from "./ViewerClockChange";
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
  try {
    readViewerClock(
      {
        transport: { ...changed, second: changed.interval[0], playing: false },
        jump: 0,
      },
      0,
    );
  } catch (error: unknown) {
    // Name the rejected field only after Film has returned its findings.
    if (!(error instanceof Error) || !Array.isArray(error.cause)) throw error;
    const { cause } = error;
    if (changed.rate <= 0)
      throw new RangeError(
        `The transport cannot advance: playback rate must be positive, got ${changed.rate}.`,
        { cause },
      );
    if (changed.interval[1] <= changed.interval[0])
      throw new RangeError(
        `The transport cannot advance: playback interval must have ordered bounds, got [${changed.interval[0]}, ${changed.interval[1]}].`,
        { cause },
      );
    if (
      changed.grid !== null &&
      (changed.grid.rate.numerator <= 0 || changed.grid.rate.denominator <= 0)
    )
      throw new RangeError(
        `The transport cannot advance: playback grid must have a positive rate, got ${changed.grid.rate.numerator}/${changed.grid.rate.denominator} at ${changed.grid.origin}.`,
        { cause },
      );
    throw error;
  }
  // A placement belongs to the domain, grid and interval it was made in.
  return placed === undefined ||
    change.clock !== undefined ||
    change.grid !== undefined ||
    change.interval !== undefined
    ? changed
    : { ...changed, placed };
}
