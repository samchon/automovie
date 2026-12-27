/** How the walls below and above one height were joined for one group of curves. */
export interface IAutoMovieRecoveryLevelJoin {
  /** Ordinal of the interval between the two sections of the height. */
  interval: number;

  /** Ordinal of the group in that interval. */
  group: number;

  /** First triangle of its flat pieces in the contour mesh. */
  firstTriangle: number;

  /** Number of triangles of its flat pieces; zero where the walls just meet. */
  triangleCount: number;

  /** Why a flat piece could not be filled, or null when the joint is closed. */
  reason: string | null;
}
