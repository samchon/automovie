import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A welded segment in its carrier's frame at the neutral pose.
 */
export interface IRider {
  /** The segment. */
  segment: IAutoMoviePhysicalSegment;

  /** Its bone's index. */
  index: number;

  /** Its rotation in the carrier's frame. */
  rotation: IAutoMovieQuaternion;

  /** A point of it in the carrier's frame. */
  place: (point: IAutoMovieVector3) => IAutoMovieVector3;
}
