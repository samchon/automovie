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
  const seconds: number = now.seconds + wallSeconds * now.rate;
  changeInspectorPlayhead(
    state,
    seconds >= now.durationSeconds
      ? { seconds: now.durationSeconds, playing: false }
      : { seconds },
  );
}
