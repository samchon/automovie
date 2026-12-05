/**
 * The shift's three envelopes.
 */
export interface IHumanSittingVolleyPhasesPhases {
  /**
   * The seat's scoot, 0 to 1.
   */
  moving: number;

  /**
   * The pressing palm's reach, 0 to 1.
   */
  reaching: number;

  /**
   * The forearm platform, 0 to 1.
   */
  platform: number;
}
