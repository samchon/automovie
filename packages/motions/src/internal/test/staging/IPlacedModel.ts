import type { IAutoMovieDeclaration, IAutoMovieStagingBody } from "@automovie/interface";

/** A declared model that stands in a staging. */
export interface IPlacedModel {
  /** The body, which names the declaration. */
  readonly body: IAutoMovieStagingBody;

  /** The declaration that gives its rig. */
  readonly declaration: IAutoMovieDeclaration;

  /** Metres from the ground to its root while it stands at rest. */
  readonly height: number;
}
