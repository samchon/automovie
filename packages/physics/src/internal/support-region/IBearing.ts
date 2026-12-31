import type { IAutoMovieVector3 } from "@automovie/interface";

/** The forces of one contact, prepared for every acceleration. */
export interface IBearing {
  /** From the mean of the contacts to this one, metres. */
  readonly arm: IAutoMovieVector3;

  readonly normal: IAutoMovieVector3;

  /** A unit direction along the support. */
  readonly tangent: IAutoMovieVector3;

  /** Cosine and sine of the half angle of the friction cone. */
  readonly cosine: number;
  readonly sine: number;
  readonly cosineSq?: number;

  /**
   * What the contact can give: the friction cone, or without a limit on its
   * pull both ways along the normal, or with friction any force.
   */
  readonly reach: "cone" | "line" | "space";
  readonly reachKind?: 0 | 1 | 2;

  /** Finite pull, newtons, by which the cone is moved. */
  readonly pull: number;
}
