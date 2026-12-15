import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The wrist a put down lays its prop with, and what it was chosen from.
 */
export interface IPutDownWrist {
  /**
   * The holding hand at the start, displayed.
   */
  hand: IAutoMovieResolvedBone;

  /**
   * The prop in the hand's frame, the grip's rigid offset.
   */
  offset: IAutoMovieRigidTransform;

  /**
   * The elbow's hint, world.
   */
  bend: IAutoMovieVector3;

  /**
   * The bone of the performer the prop is put on, if any.
   */
  on: IAutoMovieMotionHumanPutDown.IParams["on"];

  /**
   * The other prop's socket the prop is set on, if any.
   */
  onto: IAutoMovieMotionHumanPutDown.IParams["onto"];

  /**
   * The authored resting attitude laid exactly, if any.
   */
  attitude: IAutoMovieQuaternion | undefined;

  /**
   * The placing wrist.
   */
  chosen: IAutoMovieMotionHumanHand.IWrist;

  /** Remaining reachable headings for this stance, in fitted cost order. */
  alternatives?: IterableIterator<IAutoMovieMotionHumanHand.IWrist>;
}
