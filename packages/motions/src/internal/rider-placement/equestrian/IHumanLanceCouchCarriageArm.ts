import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The rider's lance arm, read from the body.
 */
export interface IHumanLanceCouchCarriageArm {
  /**
   * The upper arm's length, metres.
   */
  upperArm: number;

  /**
   * From the elbow to the grip socket, metres: the forearm and the wrist's
   * distance to the grip.
   */
  fore: number;

  /**
   * The hand's own line from the wrist to the grip socket, in the hand's
   * frame, which the tool's axis is read in.
   */
  line: IAutoMovieVector3;
}
