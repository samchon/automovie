import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IViewerClock } from "../playback/IViewerClock";

/** The package's clock with the second it shows, and the readers of both. */
export interface IInspectorPlayheadState {
  readonly clock: IViewerClock;

  /** The second shown, which a frame grid holds behind the clock's cursor. */
  seconds: number;

  /** The subject's duration, zero until an instance is ready. */
  durationSeconds: number;

  snapshot: AutoMovieViewerInspectorPlayhead.ISnapshot;
  readonly listeners: Set<() => void>;
}
