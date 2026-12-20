import { AutoMovieCompiler, type IAutoMovieCompilerFilm } from "@automovie/compiler";

import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { changeInspectorPlayhead } from "./changeInspectorPlayhead";

/** Advance by wall time and stop at the exact subject end. */
export function advanceInspectorPlayhead(
  state: IInspectorPlayheadState,
  wallSeconds: number,
): void {
  const now: AutoMovieViewerInspectorPlayhead.ISnapshot = state.snapshot;
  if (!now.playing || wallSeconds <= 0) return;
  state.compiler ??= new AutoMovieCompiler();
  const result: ReturnType<IAutoMovieCompilerFilm["playback"]> =
    state.compiler.film.playback(
      {
        clock: "film",
        interval: [0, now.durationSeconds],
        second: now.seconds,
        grid: null,
        rate: now.rate,
        mode: "once",
        playing: true,
      },
      wallSeconds,
    );
  if (!result.success) {
    changeInspectorPlayhead(state, { playing: false });
    throw new Error(result.errors.map((error) => error.reason).join("\n"), {
      cause: result.errors,
    });
  }
  changeInspectorPlayhead(state, {
    seconds: result.value.second,
    playing: result.value.next.playing,
  });
}
