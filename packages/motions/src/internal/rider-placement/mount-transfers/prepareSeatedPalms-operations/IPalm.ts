import { prepareHandReach } from "../../../body-kinematics/prepareHandReach";
import { prepareThighSkin } from "../../../collider-placement/prepareThighSkin";

/**
 * The thigh intersection and hand support function in their own rigid
 * coordinates.
 */
export interface IPalm {
  /**
   * Put the fixed skin hit onto a current resolved thigh bone.
   */
  readonly skin: ReturnType<typeof prepareThighSkin>;

  /**
   * Depth of the flat hand past its palm along a world direction at a world
   * rotation of the hand, metres.
   */
  readonly reach: ReturnType<ReturnType<typeof prepareHandReach>>;
}
