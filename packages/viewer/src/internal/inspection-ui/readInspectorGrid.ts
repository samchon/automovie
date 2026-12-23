import type { IAutoMovieCompilerFilm } from "@automovie/interface";
import { AutoMovieRenderVideo } from "@automovie/render";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

/**
 * The frames a subject's playback stands on: the playhead's own grid, or the
 * subject's rate from zero while playback also shows the instants between. Null
 * without a subject or without a rate the film clock can count.
 */
export function readInspectorGrid(
  context: Pick<AutoMovieViewerInspector.ICommandContext, "playhead" | "fps">,
): IAutoMovieCompilerFilm.IGrid | null {
  if (context.fps === null) return null;
  const { grid } = context.playhead.getSnapshot();
  if (grid !== null) return grid;
  const rate: ReturnType<typeof AutoMovieRenderVideo.frameRate> =
    AutoMovieRenderVideo.frameRate(context.fps);
  return rate.success ? { rate: rate.value, origin: 0 } : null;
}
