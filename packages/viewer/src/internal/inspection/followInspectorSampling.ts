import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";

/**
 * Play the range a request samples evenly.
 *
 * A request for single seconds names no range, so it leaves the played one as
 * it is: a pause turns the request into the paused second, and playback then
 * continues in the same range. A range that starts after the subject's end has
 * no second to play and changes nothing; its capture is refused by its owner.
 *
 * @param playhead The playhead, which knows the subject's duration.
 * @param request The request drawn.
 */
export function followInspectorSampling(
  playhead: Pick<AutoMovieViewerInspectorPlayhead, "getSnapshot" | "set">,
  request: Pick<IAutoMovieCapturePlanRequest, "sampling" | "cue">,
): void {
  const { sampling, cue }: typeof request = request;
  if (cue !== undefined || sampling.kind !== "even") return;
  const { durationSeconds }: AutoMovieViewerInspectorPlayhead.ISnapshot =
    playhead.getSnapshot();
  const end: number = Math.min(sampling.to ?? durationSeconds, durationSeconds);
  if (sampling.from < end) playhead.set({ interval: [sampling.from, end] });
}
