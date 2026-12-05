/**
 * How far a knee crouch's joints are through their movement, each 0 to 1
 * (`kneeLegs`): the knee's flexion, which the hips' drop and the spine
 * follow; the ankle's dorsiflexion, which tilts the shank and lifts the
 * heel; and the pelvis's tilt.
 */
export interface IHumanTrunkPoseKneeShares {
  /**
   * The knee's share, which the thigh, the hips and the spine follow.
   */
  knee: number;

  /**
   * The ankle's share, which tilts the shank and lifts the heel.
   */
  ankle: number;

  /**
   * The pelvis's share of its tilt.
   */
  pelvis: number;
}
