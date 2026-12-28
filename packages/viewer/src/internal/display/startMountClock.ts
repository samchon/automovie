import type { AutoMovieViewer } from "../../mount/AutoMovieViewer";
import type { IViewerClock } from "../playback/IViewerClock";
import { admitViewerClock } from "../playback/admitViewerClock";
import { createViewerClock } from "../playback/createViewerClock";
import { snapshotViewerClockChange } from "../playback/snapshotViewerClockChange";

/**
 * Start the clock of a canvas mount at the first second of its interval.
 *
 * Without settings it runs from 0 in real time and has no end that a person
 * could reach: the interval ends at the largest number, which the film clock
 * accepts because the span is finite.
 *
 * @param settings Fields the caller sets.
 * @returns The running clock.
 * @throws {Error} When the film clock cannot play the settings.
 */
export function startMountClock(
  settings: AutoMovieViewer.IMountClock = {},
): IViewerClock {
  const clock: IViewerClock = createViewerClock([0, Number.MAX_VALUE], null);
  const admitted: IViewerClock["transport"] = admitViewerClock(
    clock,
    snapshotViewerClockChange(settings),
  );
  clock.transport = {
    ...admitted,
    second: admitted.interval[0],
    playing: true,
  };
  return clock;
}
