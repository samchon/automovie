import type { IAutoMovieProductionReader } from "@automovie/interface";

/** Two bodies of a staging that touch because a statement of its author says so. */
export interface IStagedContact extends Pick<IAutoMovieProductionReader.IProjection, "start" | "end" | "endInclusive"> {
  /** Id of one body. */
  readonly a: string;

  /** Id of the other body, or the same one that touches itself. */
  readonly b: string;

  /** How deep the bodies were found in each other, metres. */
  readonly depth: number;
}
