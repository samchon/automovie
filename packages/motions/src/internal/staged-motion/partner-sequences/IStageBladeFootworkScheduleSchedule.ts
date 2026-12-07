import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStageBladeFootworkScheduleProfile } from "./IStageBladeFootworkScheduleProfile";

/**
 * A footwork's profile, feet, travel, clock and plants.
 */
export interface IStageBladeFootworkScheduleSchedule {
  /**
   * The style's profile.
   */
  profile: IStageBladeFootworkScheduleProfile;

  /**
   * The first foot to travel.
   */
  first: AutoMovieHumanSide;

  /**
   * The mark shift, world metres.
   */
  travel: IAutoMovieVector3;

  /**
   * The feet's lifts and settles and the prop cue.
   */
  clock: IAutoMovieMotionClock;

  /**
   * Each foot's plants outside its travel.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];
}
