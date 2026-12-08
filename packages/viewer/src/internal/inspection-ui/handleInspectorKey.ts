import { AutoMovieRenderFrameGrid } from "@automovie/render";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";

/**
 * The elements that take a key themselves: fields, buttons, disclosure
 * summaries, links, editable text and the widgets that answer Space or arrows
 * by their role.
 */
const INTERACTIVE: string = [
  "input",
  "select",
  "textarea",
  "button",
  "summary",
  "a[href]",
  '[contenteditable]:not([contenteditable="false"])',
  "[role=button]",
  "[role=tab]",
  "[role=checkbox]",
  "[role=slider]",
  "[role=switch]",
].join(", ");

/** Apply editor preview shortcuts outside interactive controls. */
export function handleInspectorKey(
  event: AutoMovieViewerInspector.IHandleKeyEvent,
  playhead: AutoMovieViewerInspectorPlayhead,
  fps: number | null,
): AutoMovieViewerInspector.IHandleKeyResult {
  // A shortcut, or a key a control answers itself, stays with the page.
  if (event.ctrlKey || event.metaKey || event.altKey)
    return { handled: false, seconds: null };
  if (event.target !== null && event.target.closest(INTERACTIVE) !== null)
    return { handled: false, seconds: null };

  function seek(seconds: number): number {
    playhead.seek(seconds);
    return playhead.getSnapshot().seconds;
  }
  function step(direction: -1 | 1): number {
    playhead.pause();
    const {
      seconds,
      durationSeconds,
    }: AutoMovieViewerInspectorPlayhead.ISnapshot = playhead.getSnapshot();
    if (fps === null) return seek(seconds + direction / 24);

    const last: number = AutoMovieRenderFrameGrid.last(durationSeconds, fps);
    const frame: number = AutoMovieRenderFrameGrid.nearest(
      seconds,
      durationSeconds,
      fps,
      last,
    );
    return seek(
      AutoMovieRenderFrameGrid.time(frame + direction, durationSeconds, fps),
    );
  }
  function toggle(): null {
    if (playhead.getSnapshot().playing) playhead.pause();
    else playhead.play();
    return null;
  }
  const moves: Readonly<Record<string, () => number | null>> = {
    " ": toggle,
    k: toggle,
    K: toggle,
    j: (): number => seek(playhead.getSnapshot().seconds - 1),
    J: (): number => seek(playhead.getSnapshot().seconds - 1),
    l: (): number => seek(playhead.getSnapshot().seconds + 1),
    L: (): number => seek(playhead.getSnapshot().seconds + 1),
    ",": (): number => step(-1),
    ".": (): number => step(1),
    Home: (): number => seek(0),
    End: (): number => seek(playhead.getSnapshot().durationSeconds),
  };
  const move: (() => number | null) | undefined = Object.hasOwn(
    moves,
    event.key,
  )
    ? moves[event.key]
    : undefined;
  return move === undefined
    ? { handled: false, seconds: null }
    : { handled: true, seconds: move() };
}
