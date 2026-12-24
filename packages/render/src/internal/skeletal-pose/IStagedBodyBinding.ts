import type { IAutoMovieStagedSampleBody } from "@automovie/interface";

/** What writes the samples of one body onto its drawn model. */
export interface IStagedBodyBinding {
  /** Links that nothing of the model rides, by id. They move and nothing shows it. */
  readonly bare: readonly string[];

  /** Channels that no output of the model carries, by id. */
  readonly silent: readonly string[];

  /** Draw one sample. A body that does not exist is hidden and nothing else is written. */
  write(sample: IAutoMovieStagedSampleBody): void;
}
