import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerClock } from "./IViewerClock";
import type { IViewerTransportHold } from "./IViewerTransportHold";
import type { IViewerTransportPlacement } from "./IViewerTransportPlacement";

/** One transport: its clock, what it displays, its sound and its listeners. */
export interface IViewerTransportState {
  readonly options: AutoMovieViewerTransport.IOptions;

  /** The one clock, whose cursor may stand outside its interval when stopped. */
  readonly clock: IViewerClock;

  /** The source's range. */
  readonly available: Readonly<AutoMovieViewerTransport.IRange>;

  /** Last second the producer displayed. */
  displayed: IViewerTransportPlacement;

  /** Last second asked of the producer. */
  requested: IViewerTransportPlacement;

  /** Whether an asynchronous placement has not settled. */
  pending: boolean;

  /** Clock reading, in milliseconds, at which the cursor held. */
  anchor: number;

  /** Raised by every action that supersedes a pending start. */
  generation: number;

  /** Whether a start waits for its sound. */
  starting: boolean;

  /** Whether playback starts the sound source. */
  sound: boolean;

  /** Whether the sound source runs, and so times the clock when it can. */
  sounding: boolean;

  held: IViewerTransportHold | null;
  error: string | null;
  disposed: boolean;
  snapshot: AutoMovieViewerTransport.ISnapshot;
  readonly listeners: Set<() => void>;
}
