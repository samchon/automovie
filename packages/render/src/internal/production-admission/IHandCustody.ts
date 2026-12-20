import type { IAutoMoviePerformanceReader, IAutoMovieProductionReader } from "@automovie/interface";

/** Contact windows already projected onto the mounted film's clock. */
export interface IHandCustody {
  readonly paths: Readonly<Record<string, string>>;
  readonly windows: readonly (Pick<IAutoMoviePerformanceReader.ICustody, "carrier" | "prop" | "site"> &
    Pick<IAutoMovieProductionReader.IProjection, "start" | "end" | "endInclusive">)[];
}
