import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * A sitting-volleyball shift's phases over its ratio (World ParaVolley Rule
 * 9.4.1, the pelvis kept on the court): the palm reaches to its plant by
 * `PLANT`, the seat scoots on it from `PLANT` to `RELEASE`, the palm lifts and
 * the forearms come to the receive platform by `RECEIVE`, and the platform
 * eases off by the end, each a minimum-jerk share (provisional staging).
 * Returns: How far the seat has scooted, the palm reaches, and the platform is
 * formed, each 0 to 1, by the shift's ratio, 0 to 1.
 */
export function prepareHumanSittingVolleyPhases(): (
  ratio: number,
) => humanSittingVolleyPhases.IPhases {
  const { PLANT, RELEASE, RECEIVE } = humanSittingVolleyPhases;
  const { share: eased } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const scoot: number = RELEASE - PLANT;
  const lift: number = RECEIVE - RELEASE;
  const ease: number = 1 - RECEIVE;
  return (ratio: number): humanSittingVolleyPhases.IPhases => {
    const lifted: number = eased((ratio - RELEASE) / lift);
    return {
      moving: eased((ratio - PLANT) / scoot),
      reaching: eased(ratio / PLANT) * (1 - lifted),
      platform: lifted * (1 - eased((ratio - RECEIVE) / ease)),
    };
  };
}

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
