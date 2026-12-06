/**
 * A knee crouch's leg angles at its lowest pose, degrees (`kneeAngles`).
 */
export interface IHumanTrunkPoseKneeAngles {
  /**
   * The ankle's dorsiflexion.
   */
  dorsiflexion: number;

  /**
   * The shank's forward tilt.
   */
  shankTilt: number;

  /**
   * The thigh's forward tilt.
   */
  thighTilt: number;

  /**
   * The hip's flexion range.
   */
  hipRange: number;
}
