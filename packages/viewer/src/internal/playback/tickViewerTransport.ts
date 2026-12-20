import { AutoMovieCompiler, type IAutoMovieCompilerFilm } from "@automovie/compiler";

import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { pauseViewerTransport } from "./pauseViewerTransport";
import { readViewerTransportClock } from "./readViewerTransportClock";

/** Place the current clock frame and display the exact interval end. */
export function tickViewerTransport(
  state: IViewerTransportState,
  transport: IViewerTransportView,
): boolean {
  if (!transport.playing) return false;
  let changed: boolean = false;
  try {
    state.compiler ??= new AutoMovieCompiler();
    const result: ReturnType<IAutoMovieCompilerFilm["playback"]> =
      state.compiler.film.playback(
        {
          clock: "film",
          interval: [transport.interval.start, transport.interval.end],
          second: state.origin,
          grid: {
            origin: 0,
            rate: state.options.frameRate,
          },
          rate: state.rate,
          mode: "once",
          playing: true,
        },
        (readViewerTransportClock(state) - state.wall) / 1000,
      );
    if (!result.success)
      throw new Error(result.errors.map((error) => error.reason).join("\n"), {
        cause: result.errors,
      });
    const seconds: number = result.value.second;
    if (seconds !== transport.seconds) {
      state.options.place(seconds);
      transport.seconds = seconds;
      changed = true;
    }
    if (!result.value.next.playing)
      pauseViewerTransport(state, transport);
    return changed;
  } catch (error: unknown) {
    transport.error = error instanceof Error ? error.message : String(error);
    pauseViewerTransport(state, transport);
    throw error;
  }
}
