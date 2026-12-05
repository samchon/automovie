import type { IHumanSwungLegJoints } from "./IHumanSwungLegJoints";

/**
 * A swung leg's keys over a swing whose world trajectory leaves the range.
 */
export interface IHumanSwungLegKeys {
  /**
   * The second the window opens, action seconds.
   */
  start: number;

  /**
   * The second the window closes, action seconds.
   */
  end: number;

  /**
   * The joints where the window opens.
   */
  from: IHumanSwungLegJoints;

  /**
   * The joints at the window's middle.
   */
  apex: IHumanSwungLegJoints;

  /**
   * The joints where the window closes.
   */
  to: IHumanSwungLegJoints;
}
