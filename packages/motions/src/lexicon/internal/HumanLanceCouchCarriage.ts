import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * `HumanLanceCouchCarriage` and its records.
 */
export namespace HumanLanceCouchCarriage {
  /*
   * A mounted arm's carriage of a held lance: the hand's frame and the elbow
   * that lays it with the wrist neutral.
   */
  export interface ICarriage {
    /*
     * The hand's grip frame, seat-frame metres and rotation.
     */
    hand: IAutoMovieMotionHumanStrikingHeld.IHandFrame;

    /*
     * The elbow, seat-frame metres.
     */
    elbow: IAutoMovieVector3;
  }

  /*
   * The rider's lance arm, read from the body.
   */
  export interface IArm {
    /*
     * The upper arm's length, metres.
     */
    upperArm: number;

    /*
     * From the elbow to the grip socket, metres: the forearm and the wrist's
     * distance to the grip.
     */
    fore: number;

    /*
     * The hand's own line from the wrist to the grip socket, in the hand's
     * frame, which the tool's axis is read in.
     */
    line: IAutoMovieVector3;
  }
}
