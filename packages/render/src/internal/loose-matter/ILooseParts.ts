import type {
  IAutoMovieStagedLoose,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";

/** What draws the loose parts of one body. */
export interface ILooseParts {
  /**
   * Learn from the stored states of a motion where the points of a cut part come from,
   * so that they keep their texture.
   */
  readonly learn: (blocks: readonly IAutoMovieStagedLoose[]) => void;

  /** Draw the points of one sample. The object of the model stands where the sample puts it. */
  readonly write: (
    sample: Pick<IAutoMovieStagedSamplePresent, "loose" | "cells">,
  ) => void;
}
