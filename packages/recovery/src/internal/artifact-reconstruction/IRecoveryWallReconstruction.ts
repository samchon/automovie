import type {
  IAutoMovieMesh,
  IAutoMovieRecoveryReconstruction,
} from "@automovie/interface";

/** A reconstruction with the walls of open curves as they are after the joints. */
export interface IRecoveryWallReconstruction {
  reconstruction: IAutoMovieRecoveryReconstruction;

  /** One mesh for each given wall, in the given order. */
  walls: IAutoMovieMesh[];
}
