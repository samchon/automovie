import { AutoMovieRenderFrameGrid } from "@automovie/render";

/**
 * The second the inspector shows an event at: the subject's regular frame
 * nearest to it, its exact end, or the event's own second without a frame rate.
 */
export function readInspectorEventTime(
  seconds: number,
  durationSeconds: number,
  fps: number | null,
): number {
  return fps === null
    ? seconds
    : AutoMovieRenderFrameGrid.time(
        AutoMovieRenderFrameGrid.nearest(
          seconds,
          durationSeconds,
          fps,
          AutoMovieRenderFrameGrid.last(durationSeconds, fps),
        ),
        durationSeconds,
        fps,
      );
}
