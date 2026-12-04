import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

export function publishDisplayFrame(
  request: AutoMovieViewerDisplay.IPublishCompletedFrameRequest,
): void {
  /*
   * Notify a supported canvas subscriber from the actual draw-completion owner.
   * The application explicitly subscribes with the public canvas attribute;
   * ordinary unobserved renders allocate no event. Native synchronous DOM
   * delivery avoids SDK replacements and also works across separately bundled
   * consumers. An explicit original redraw is meaningful even when camera, clock
   * and model facts match the preceding frame: graphics recovery still needs new
   * pixels. Ordinary producers retain their supplied idle/change classification.
   *
   * A canvas's own `dispatchEvent` serves, and its listeners receive the event
   * typed through `HTMLElementEventMap`.
   *
   * Completion belongs to the original draw producer. This publisher contributes
   * capture authority without implementing validation or delivery gates.
   */
  const { canvas, frame, explicitDraw = false } = request;
  if (canvas.getAttribute?.("data-automovie-frame-observer") !== "on") return;
  canvas.dispatchEvent?.(
    new CustomEvent<AutoMovieViewerDisplay.ICompletedFrame>(
      "automovie:completed-frame",
      { detail: explicitDraw ? { ...frame, changed: true } : frame },
    ),
  );
}

export function redrawDisplayFrame(
  request: AutoMovieViewerDisplay.IRedrawCompletedFrameRequest,
): void {
  const { seconds, options } = request;
  if (seconds < 0) throw new Error("A redraw requires nonnegative seconds.");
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
