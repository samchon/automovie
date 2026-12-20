import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";

/** Publish a fresh snapshot before notifying its listeners. */
export function changeInspectorPlayhead(
  state: IInspectorPlayheadState,
  patch: Partial<AutoMovieViewerInspectorPlayhead.ISnapshot>,
): void {
  const next: AutoMovieViewerInspectorPlayhead.ISnapshot = {
    ...state.snapshot,
    ...patch,
  };
  if (
    next.seconds === state.snapshot.seconds &&
    next.durationSeconds === state.snapshot.durationSeconds &&
    next.playing === state.snapshot.playing &&
    next.rate === state.snapshot.rate &&
    next.jump === state.snapshot.jump
  )
    return;
  state.snapshot = next;
  if (!next.playing) {
    state.compiler?.close();
    delete state.compiler;
  }
  for (const listener of [...state.listeners]) listener();
}
