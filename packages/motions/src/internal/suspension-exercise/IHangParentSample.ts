import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * The last parent frame one site's reader sampled, offered once to the other.
 */
export interface IHangParentSample {
  /** The site reader that sampled it. */
  site: IAutoMovieMotionHumanPropReader;

  /** The prop's own reader. */
  reader: IAutoMovieMotionHumanPropReader;

  /** The reader's frame function at the time of sampling. */
  read: IAutoMovieMotionHumanPropReader["frame"];

  /** The prop at the time of sampling. */
  prop: IAutoMovieMotionHumanProp;

  /** The film second sampled. */
  time: number;

  /** The sampled frame. */
  frame: IAutoMovieRigidTransform;
}
