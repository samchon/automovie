import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { type IHumanLungePivotSchedule } from "./HumanLungePivot";

/*
 * The records of HumanLungeStance.
 */
/**
 * The lunging handler's stance, prepared once per lunge.
 */
export interface IHumanLungeStanceStance {
  /**
   * The circle's centre between the entry's feet, on the ground, world
   * metres.
   */
  centre: IAutoMovieVector3;

  /**
   * The pivot steps planned on the horse's bearing.
   */
  schedule: IHumanLungePivotSchedule;

  /**
   * The stance at an action second.
   */
  at: (
    t: number,
    horse: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanPosture;
}
