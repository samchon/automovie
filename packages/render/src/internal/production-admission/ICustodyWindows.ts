import type {
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/** When something carries something else, already projected onto the mounted film's clock. */
export interface ICustodyWindows {
  readonly paths: Readonly<Record<string, string>>;
  readonly windows: readonly (Pick<IAutoMoviePerformanceReader.ICustody, "carrier" | "prop" | "bone"> &
    Pick<IAutoMovieProductionReader.IProjection, "start" | "end" | "endInclusive">)[];
}
