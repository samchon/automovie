import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/*
 * The footprints of a stair climb: each foot's settled flat sole on its tread
 * at the standing lateral place, its leg placement and its sole points about
 * the ankle. `climbStairs` owns the flight and the timing.
 */

/**
 * A footprint: the foot's placement and the tread it is on, 0 for the floor.
 */
export interface IClimbStairsPrintsPrint {
  /**
   * The ankle and foot rotation, world metres.
   */
  placement: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The tread, 1 the first; 0 for the floor before the flight.
   */
  level: number;
}
