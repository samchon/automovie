import type { IViewerTransportState } from "./IViewerTransportState";

/**
 * Read the clock that times playback, in milliseconds.
 *
 * A sounding source that tells its elapsed time is the master, so picture and
 * sound share one crystal and cannot drift apart. Otherwise the injected or
 * browser clock times playback.
 */
export function readViewerTransportClock(state: IViewerTransportState): number {
  const elapsed: number | undefined = state.sounding
    ? state.options.audio?.elapsed?.()
    : undefined;
  return elapsed === undefined
    ? (state.options.now?.() ?? performance.now())
    : elapsed * 1000;
}
