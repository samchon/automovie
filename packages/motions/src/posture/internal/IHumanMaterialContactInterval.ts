/*
 * One interval of measured contact, seconds on the caller's clock.
 */
export interface IHumanMaterialContactInterval {
  /*
   * Start with nonpositive signed gap.
   */
  start: number;
  /*
   * End of the bearing interval.
   */
  end: number;
}
