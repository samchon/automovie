import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { changeInspectorPlayhead } from "./changeInspectorPlayhead";

/** Resume from the current second or restart at the end. */
export function playInspectorPlayhead(
  state: IInspectorPlayheadState,
): void {
  const {
    seconds,
    durationSeconds,
  }: AutoMovieViewerInspectorPlayhead.ISnapshot = state.snapshot;
  if (durationSeconds === 0) return;
  changeInspectorPlayhead(
    state,
    seconds >= durationSeconds
      ? { playing: true, seconds: 0, jump: state.snapshot.jump + 1 }
      : { playing: true },
  );
}
