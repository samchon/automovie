import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * A joint the trajectory traces: its first coordinate, and whether some knot
 * changes it.
 */
export interface ITraced {
  readonly bone: AutoMovieHumanoidBone;
  readonly first: number;
  changed: boolean;
}
