import type { IAutoMovieDeclaration, IAutoMovieStagingBody } from "@automovie/interface";

/** One of the unlike bodies on which a law of motions and garments is proven. Its id is `actor`. */
export interface IMatrixPerformer {
  readonly body: IAutoMovieStagingBody;

  /** Height of the trunk axis above the ground for a legged gait. */
  readonly height?: number;

  /** The declaration that gives its rig. Absent, the body states the rig itself. */
  readonly declaration?: IAutoMovieDeclaration;

  /** The site by which it takes hold of a thing. */
  readonly takes: string;

  /** The link that a garment goes round, and the next one, toward which it is long. */
  readonly around: readonly [link: string, next: string];
}
