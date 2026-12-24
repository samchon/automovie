import type { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILooseEnd } from "./ILooseEnd";

/** The axes of a place on points, which follow the matter around it. */
export interface ILooseEndSite {
  /** Number of the relation. */
  readonly statement: number;

  /** What is read of the points, with the attitude of the axes at rest. */
  readonly site: AutoMovieGeometryLooseSiteOperations.ILooseSite;

  /** Numbers of these points among all points, in the order of `site`. */
  readonly points: readonly number[];

  /** From the weighted place of the points to the end in these axes, metres, or `null` when it is that place. */
  readonly offset: IAutoMovieVector3 | null;

  /** What carries the root of the body, whose turn the points of a cord do not tell. */
  readonly root: Pick<ILooseEnd, "mover" | "rigid" | "shift" | "own">;
}
