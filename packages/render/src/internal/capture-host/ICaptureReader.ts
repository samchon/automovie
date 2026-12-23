import type { IAutoMovieCaptureBudget } from "@automovie/interface";

/** A reader of contact sheets and what it takes in. */
export interface ICaptureReader
  extends Readonly<
    Pick<IAutoMovieCaptureBudget, "longest" | "pixels" | "smallest">
  > {
  /** Where the values are published, or what they are derived from. */
  readonly source: string;

  /** The day the source was read, `YYYY-MM-DD`. */
  readonly read: string;
}
