import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The records of HumanBoardKey.
 */
/**
 * A boarding's seated key.
 */
export interface IHumanBoardKeyKey {
  /**
   * The seat, at the seat frame's origin, astride.
   */
  seat: IAutoMovieMotionHumanSeated.ISeat;

  /**
   * The pillion's set-back along the seat, seat-frame metres; zero alone.
   */
  behind: IAutoMovieVector3;

  /**
   * The seated key, in the seat's frame.
   */
  key: IAutoMovieMotionHumanPosture;
}
