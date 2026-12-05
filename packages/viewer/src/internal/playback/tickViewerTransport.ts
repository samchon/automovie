import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";
import { readViewerTransportClock } from "./readViewerTransportClock";

/** Place the current clock frame and display the exact interval end. */
export function tickViewerTransport(
  state: IViewerTransportState,
  transport: AutoMovieViewerTransport,
): boolean {
  if (!transport.playing) return false;
  const fps: number = state.options.fps;
  const actual: number = Math.min(
    transport.interval.end,
    state.origin + ((readViewerTransportClock(state) - state.wall) * state.rate) / 1000,
  );
  const seconds: number =
    actual === transport.interval.end
      ? actual
      : Math.max(state.origin, Math.floor(actual * fps) / fps);
  let changed: boolean = false;
  try {
    if (seconds !== transport.seconds) {
      state.options.place(seconds);
      transport.seconds = seconds;
      changed = true;
    }
    if (actual === transport.interval.end) transport.pause();
    return changed;
  } catch (error: unknown) {
    transport.error = error instanceof Error ? error.message : String(error);
    transport.pause();
    throw error;
  }
}
