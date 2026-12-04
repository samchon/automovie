/*
 * The sitting volley's phases.
 */
export namespace humanSittingVolleyPhases {
  /*
   * The ratio the palm plants at.
   */
  export const PLANT: number = 0.25;

  /*
   * The ratio the palm is released at.
   */
  export const RELEASE: number = 0.55;

  /*
   * The ratio the forearms receive at.
   */
  export const RECEIVE: number = 0.8;

  /*
   * The shift's three envelopes.
   */
  export interface IPhases {
    /*
     * The seat's scoot, 0 to 1.
     */
    moving: number;

    /*
     * The pressing palm's reach, 0 to 1.
     */
    reaching: number;

    /*
     * The forearm platform, 0 to 1.
     */
    platform: number;
  }
}
