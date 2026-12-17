/**
 * The lumbar, thoracic and cervical weights of a share over the spine.
 */
export interface IHumanTrunkPoseSpinal {
  /**
   * The lumbar joint's (`spine`) weight, not negative.
   *
   * @minimum 0
   */
  lumbar: number;

  /**
   * The thoracic joint's (`chest`) weight, not negative.
   *
   * @minimum 0
   */
  thoracic: number;

  /**
   * The cervical joint's (`neck`) weight, not negative.
   *
   * @minimum 0
   */
  cervical: number;
}
