import type { IAutoMovieRecoveryLevelJoin } from "@automovie/interface";

/** A mesh whose heights with two cuts are closed, and what each took. */
export interface IRecoveryLevelJoin {
  /** Points in the unit of the given mesh. */
  positions: number[];

  /** The given mesh, then all flat pieces, then the walls of open curves. */
  indices: number[];

  /** First triangle and number of triangles of each given range, in the given order. */
  ranges: { firstTriangle: number; triangleCount: number }[];

  /** The same for each given wall. */
  walls: { firstTriangle: number; triangleCount: number }[];
  joins: IAutoMovieRecoveryLevelJoin[];
}
