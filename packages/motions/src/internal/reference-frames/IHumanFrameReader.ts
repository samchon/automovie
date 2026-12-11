import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * A prepared frame target read at an action second.
 */
export interface IHumanFrameReader {
  /** The frame. */
  at: (t: number) => IAutoMovieRigidTransform;

  /** The frame or its located findings. */
  atResult: (t: number) => IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null>;

  /** The frame and its motion. */
  sample: (t: number) => IAutoMovieMotionFrameSample;

  /** The frame and its motion, or the findings from their observations. */
  sampleResult: (t: number) => IAutoMovieResult<IAutoMovieMotionFrameSample, IAutoMovieMotionError, null>;
}
