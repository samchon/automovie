import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanLungePivot } from "./HumanLungePivot";

/*
 * The records of HumanLungeStance.
 */
export namespace HumanLungeStance {
  /*
   * The lunging handler's stance, prepared once per lunge.
   */
  export interface IStance {
    /*
     * The circle's centre between the entry's feet, on the ground, world
     * metres.
     */
    centre: IAutoMovieVector3;

    /*
     * The pivot steps planned on the horse's bearing.
     */
    schedule: HumanLungePivot.ISchedule;

    /*
     * The stance at an action second.
     */
    at: (
      t: number,
      horse: IAutoMovieRigidTransform,
    ) => IAutoMovieMotionHumanPosture;
  }
}
