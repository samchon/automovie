import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A prepared frame target read at an action second.
 */
export interface IHumanFrameReader {
  /** The frame. */
  at: (t: number) => IAutoMovieRigidTransform;

  /** The frame and its motion. */
  sample: (t: number) => IAutoMovieMotionFrameSample;
}
