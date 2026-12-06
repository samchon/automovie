import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";

/**
 * The time action that records where playback stopped, or null unless the
 * playhead has just stopped.
 *
 * @param playing Whether the playhead was playing before this snapshot.
 * @param snapshot Current playhead snapshot.
 * @returns The time action at the stopped seconds, or null.
 */
export function stopInspectorTime(
  playing: boolean,
  snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot,
): IAutoMovieViewerInspectorAction.ITime | null {
  return playing && !snapshot.playing
    ? { type: "time", seconds: snapshot.seconds }
    : null;
}
