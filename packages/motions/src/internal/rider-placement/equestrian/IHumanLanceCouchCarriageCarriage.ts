import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * `HumanLanceCouchCarriage` and its records.
 */
/**
 * A mounted arm's carriage of a held lance: the hand's frame and the elbow
 * that lays it with the wrist neutral.
 */
export interface IHumanLanceCouchCarriageCarriage {
  /**
   * The hand's grip frame, seat-frame metres and rotation.
   */
  hand: IAutoMovieMotionHumanStrikingHeld.IHandFrame;

  /**
   * The elbow, seat-frame metres.
   */
  elbow: IAutoMovieVector3;
}
