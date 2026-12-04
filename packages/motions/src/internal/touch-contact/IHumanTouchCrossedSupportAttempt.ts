/**
 * Shoulder assistance and transport timing for hands holding distinct body
 * sites across each other.
 */
/**
 * The endpoint branch and the minimum unscaled duration of its transport.
 */
export interface IHumanTouchCrossedSupportAttempt {
  /*
   * Whether the primary arm passes below and the second arm above.
   */
  assist: boolean;
  /*
   * The free transport time of the achieved wrist path, in seconds.
   */
  reach: number;
}
