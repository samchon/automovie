import type { IAutoMovieDeclaration, IAutoMovieStagingBody } from "@automovie/interface";

/** A declared model that stands in a staging. */
export interface IPlacedModel {
  /** The body, which names the declaration. */
  readonly body: IAutoMovieStagingBody;

  /** The declaration that gives its rig. */
  readonly declaration: IAutoMovieDeclaration;

  /** Metres above the model origin at the stated root site, or the root itself. */
  readonly height: number;
}
