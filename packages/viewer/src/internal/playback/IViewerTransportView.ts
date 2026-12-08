import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";

/** The public playback fields a transport operation reads and commits. */
export interface IViewerTransportView {
  /** Last successfully displayed second. */
  seconds: number;

  /** Whether the clock is running. */
  playing: boolean;

  /** Whether playback starts the sound source. */
  sound: boolean;

  /** Last producer or sound refusal. */
  error: string | null;

  /** Closed playback interval inside the available range. */
  interval: AutoMovieViewerTransport.IRange;

  /** The source's available range. */
  readonly available: Readonly<AutoMovieViewerTransport.IRange>;
}
