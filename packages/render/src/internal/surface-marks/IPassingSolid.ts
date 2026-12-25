import type { IAutoMovieRigSolid } from "@automovie/interface";

/** A solid of a body that passes over a surface. */
export interface IPassingSolid {
  /** Number of the body. */
  readonly body: number;

  /** Number of its link. */
  readonly link: number;

  /** The solid in the axes of the link. */
  readonly solid: IAutoMovieRigSolid;
}
