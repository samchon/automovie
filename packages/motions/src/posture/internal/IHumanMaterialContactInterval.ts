/*
 * One closed interval of measured contact, seconds on the caller's clock.
 */
export interface IHumanMaterialContactInterval {
  /*
   * Start with nonpositive signed gap.
   */
  from: number;
  /*
   * End of the bearing interval.
   */
  to: number;
}
