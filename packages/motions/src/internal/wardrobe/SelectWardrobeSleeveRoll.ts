
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Select one fixed roll that reaches the entry, plane and exit keys. */
export type SelectWardrobeSleeveRoll = (
  points: readonly IAutoMovieVector3[],
  rotations: readonly IAutoMovieQuaternion[],
) => IAutoMovieQuaternion;
