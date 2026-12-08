import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where a contact is aimed: its point, whether that lies on the floor, and the
 * axes the point constrains.
 */
export interface IAimed {
  point: IAutoMovieVector3;
  floor: boolean;
  axes: readonly ("x" | "y" | "z")[];
}
