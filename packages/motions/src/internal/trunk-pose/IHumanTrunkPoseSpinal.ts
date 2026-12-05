/**
 * The lumbar, thoracic and cervical weights of a share over the spine.
 */
export interface IHumanTrunkPoseSpinal {
  /**
   * The lumbar joint's (`spine`) weight, not negative.
   */
  lumbar: number;

  /**
   * The thoracic joint's (`chest`) weight, not negative.
   */
  thoracic: number;

  /**
   * The cervical joint's (`neck`) weight, not negative.
   */
  cervical: number;
}
