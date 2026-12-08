import type {
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A swing as the solve reads it.
 */
export interface ISwing {
  /**
   * The swing joining its settled stance ends, at a ratio of it.
   */
  read: (u: number) => IAutoMovieMotionHumanWalkFoot.IFoot;

  /**
   * A running swing's departure excess: how far its leg's reach moves the stance
   * it leaves, world metres; none for a walk's.
   */
  excess: IAutoMovieVector3 | undefined;

  /**
   * A backward walking swing's thigh flexion bound, radians; none otherwise.
   */
  flexion: number | undefined;

  /**
   * Its floor-clearing lift at a ratio of it, metres.
   */
  lift: (u: number) => number[];

  /**
   * Whether its ranges fade to its landing.
   */
  fades: boolean;
}
