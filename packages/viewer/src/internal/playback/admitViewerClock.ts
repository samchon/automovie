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
