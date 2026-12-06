import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";

/** The current snapshot and its registered listeners. */
export interface IInspectorPlayheadState {
  snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot;
  readonly listeners: Set<() => void>;
}
