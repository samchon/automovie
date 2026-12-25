import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

/**
 * Redraw one scene time through the original producer and require that it
 * completes a new frame at exactly that time, publishing a redraw the producer
 * finished without counting it.
 *
 * @param request Scene seconds and the producer's completion readers.
 */
export function redrawDisplayFrame(
  request: AutoMovieViewerDisplay.IRedrawCompletedFrameRequest,
): void {
  const { seconds, options } = request;
  if (!Number.isFinite(seconds) || seconds < 0)
    throw new Error("A redraw requires nonnegative seconds.");
  const before: number = options.completedCount();
  const previous: Omit<AutoMovieViewerDisplay.ICompletedFrame, "control"> | undefined =
    options.readFrame();
  options.produce(seconds);
  if (options.completedCount() === before) {
    const current: Omit<AutoMovieViewerDisplay.ICompletedFrame, "control"> | undefined =
      options.readFrame();
    if (current === undefined || current === previous)
      throw new Error(
        "The original viewer producer did not complete a new redraw.",
      );
    if (
      current.elapsedSeconds !== undefined &&
      current.elapsedSeconds !== seconds
    )
      throw new Error(
        "The original viewer producer completed a different scene time.",
      );
    options.publish(current, seconds);
  }
  if (
    options.completedCount() === before ||
    options.completedSeconds() !== seconds
  )
    throw new Error(
      "The original viewer producer did not complete the requested scene time.",
    );
}
