import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";

/** Mutable playback timing and the producer supplied for the review. */
export interface IViewerTransportState {
  readonly options: AutoMovieViewerTransport.IOptions;
  rate: number;
  wall: number;
  origin: number;
  generation: number;
}
