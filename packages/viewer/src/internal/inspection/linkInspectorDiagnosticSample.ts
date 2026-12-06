import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticSample } from "./IInspectorDiagnosticSample";
import type { IInspectorPlayhead } from "./IInspectorPlayhead";

/**
 * How the current sample continues the previous one: by uninterrupted playback,
 * by the next output frame, or not at all.
 */
export function linkInspectorDiagnosticSample(
  previous: IInspectorDiagnosticSample | undefined,
  scope: string,
  time: IAutoMovieInspectionDiagnostics.ITime,
  playhead: IInspectorPlayhead,
): IAutoMovieViewerInspectorScene.EpisodeBasis | undefined {
  if (
    previous === undefined ||
    previous.scope !== scope ||
    time.filmTime <= previous.time.filmTime
  )
    return undefined;
  if (playhead.playing)
    return previous.playing && previous.jump === playhead.jump
      ? "playback"
      : undefined;
  const frame: number | undefined = previous.time.outputFrame;
  return frame !== undefined && time.outputFrame === frame + 1
    ? "frames"
    : undefined;
}
