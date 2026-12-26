import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { describeInspectorPlayhead } from "./describeInspectorPlayhead";

/** Replace the snapshot and tell the listeners, when anything they read moved. */
export function publishInspectorPlayhead(state: IInspectorPlayheadState): void {
  const last: AutoMovieViewerInspectorPlayhead.ISnapshot = state.snapshot;
  const next: AutoMovieViewerInspectorPlayhead.ISnapshot =
    describeInspectorPlayhead(state);
  if (
    (
      Object.keys(next) as (keyof AutoMovieViewerInspectorPlayhead.ISnapshot)[]
    ).every(
      (key: keyof AutoMovieViewerInspectorPlayhead.ISnapshot): boolean =>
        next[key] === last[key],
    )
  )
    return;
  state.snapshot = next;
  const failures: unknown[] = [];
  for (const listener of [...state.listeners]) {
    try {
      listener();
    } catch (error: unknown) {
      failures.push(error);
    }
  }
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1)
    throw new AggregateError(
      failures,
      `${failures.length} playhead snapshot listeners threw.`,
    );
}
