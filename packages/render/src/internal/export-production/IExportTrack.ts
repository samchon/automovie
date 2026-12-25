import type {
  IAutoMovieExportError,
  IAutoMovieExportSource,
} from "@automovie/interface";

/** One property of a node of the exported hierarchy and how it is read off the drawn model. */
export interface IExportTrack extends Pick<
  IAutoMovieExportSource.IChannel,
  "source" | "path" | "interpolation"
> {
  /** Read the local value as the model stands now. */
  readonly read: () => number[] | IAutoMovieExportError;
}
