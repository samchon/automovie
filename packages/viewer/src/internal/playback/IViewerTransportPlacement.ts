import type { AutoMovieCompilerSide } from "@automovie/interface";

/** One second to display and the limit it shows at a boundary. */
export interface IViewerTransportPlacement {
  readonly second: number;
  readonly side: AutoMovieCompilerSide | undefined;
}
