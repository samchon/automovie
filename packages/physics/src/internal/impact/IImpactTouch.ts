import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";

/** One touch of the request with the directions of its three rows. */
export interface IImpactTouch {
  /** As it was given. */
  readonly source: AutoMoviePhysicsImpact.ITouch;

  /** Its first row in the system. */
  readonly row: number;

  /** The unit normal and two unit directions across it. */
  readonly axes: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
}
