/**
 * Seconds of an aperture passage's two free transports (`ITravel.free`).
 */
export interface IFreePutDownRoute {
  /**
   * The carry's, from its start.
   */
  carry: number;

  /**
   * The retreat's, before its end, sampled backward on exit.
   */
  retreat: number;
}
