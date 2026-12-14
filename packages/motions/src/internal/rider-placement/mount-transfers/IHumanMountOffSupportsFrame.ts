import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { HumanMountOffSupportsRead } from "./HumanMountOffSupportsRead";
import type { IHumanMountOffSupportsRate } from "./IHumanMountOffSupportsRate";

/*
 * A dismount's material-frame custody up to the instant it leaves support.
 */
/**
 * A prepared world frame, frozen at the actual release for flight.
 */
export interface IHumanMountOffSupportsFrame extends IHumanMountOffSupportsRate {
  /**
   * The last held pose, on the exact release second.
   */
  readonly end: IAutoMovieRigidTransform;

  /**
   * The world frame at an action second.
   */
  at: HumanMountOffSupportsRead;
}
