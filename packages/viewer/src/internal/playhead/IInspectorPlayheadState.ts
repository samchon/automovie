import type { AutoMovieCompiler } from "@automovie/compiler";

import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";

/** The current snapshot and its registered listeners. */
export interface IInspectorPlayheadState {
  compiler?: AutoMovieCompiler;
  snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot;
  readonly listeners: Set<() => void>;
}
