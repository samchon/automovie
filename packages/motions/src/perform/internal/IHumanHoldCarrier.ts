import type {
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * A span's carrier frame at a film second: the hand's grip socket, the bone it
 * is worn on or the other prop's socket it is mounted on
 * (`prepareHumanHoldCarrier`).
 */
export interface IHumanHoldCarrier {
  /*
   * Parameter w: The span.
   * Parameter at: Film seconds.
   * Parameter supplied: The performer reading the prop and their own bones,
   * for a socket on a prop they carry.
   * Returns: The carrier's world frame.
   */
  (
    w: IAutoMovieMotionHumanPerformanceState.IGrip,
    at: number,
    supplied?: IAutoMovieMotionHumanPerformanceHold.IPropOwn,
  ): IAutoMovieRigidTransform;
}
