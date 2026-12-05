import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One key of a rigid path.
 */
export interface IHumanPathKey {
  /** Whether the path rests here or passes through. */
  type: "stop" | "pass";

  /** Action seconds. */
  time: number;

  /** The place, metres. */
  point: IAutoMovieVector3;

  /** The rotation. */
  rotation: IAutoMovieQuaternion;
}
