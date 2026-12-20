import type { AutoMovieCompiler } from "@automovie/compiler";

import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";

/** Mutable playback timing and the producer supplied for the review. */
export interface IViewerTransportState {
  compiler?: AutoMovieCompiler;
  readonly options: AutoMovieViewerTransport.IOptions;
  rate: number;
  wall: number;
  origin: number;
  generation: number;
}
