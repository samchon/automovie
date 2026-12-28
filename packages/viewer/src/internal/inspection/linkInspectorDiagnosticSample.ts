import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionMarks } from "@automovie/render";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IInspectorDiagnosticSample } from "./IInspectorDiagnosticSample";
import type { IInspectorPlayhead } from "./IInspectorPlayhead";

/**
 * How the current sample continues the previous one: by uninterrupted playback,
 * by the next output frame, or not at all. Both require the same continuous
 * source shot clock so findings never merge across a cut.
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
    time.filmTime <= previous.time.filmTime ||
    !AutoMovieRenderInspectionMarks.sameShotClock(
      previous.shotClock ?? previous.time,
      time,
    )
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
