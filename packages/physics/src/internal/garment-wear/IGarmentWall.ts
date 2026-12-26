import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

/** A standing surface that a cloth may touch, raised to where the cloth rests on it. */
export interface IGarmentWall extends IAutoMovieRigSolidMesh {
  /**
   * Metres that it keeps at least between itself and the middle of the cloth. Absent, half of the
   * cloth's thickness alone.
   */
  readonly clearance?: number;
}
