import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { HUMAN_SITTING_VOLLEY_PHASES_PLANT as PLANT } from "./HUMAN_SITTING_VOLLEY_PHASES_PLANT";
import { HUMAN_SITTING_VOLLEY_PHASES_RECEIVE as RECEIVE } from "./HUMAN_SITTING_VOLLEY_PHASES_RECEIVE";
import { HUMAN_SITTING_VOLLEY_PHASES_RELEASE as RELEASE } from "./HUMAN_SITTING_VOLLEY_PHASES_RELEASE";
import type { IHumanSittingVolleyPhasesPhases } from "./IHumanSittingVolleyPhasesPhases";

/**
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
) => IHumanSittingVolleyPhasesPhases {
  const { share: eased } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const scoot: number = RELEASE - PLANT;
  const lift: number = RECEIVE - RELEASE;
  const ease: number = 1 - RECEIVE;
  return (ratio: number): IHumanSittingVolleyPhasesPhases => {
    const lifted: number = eased((ratio - RELEASE) / lift);
    return {
      moving: eased((ratio - PLANT) / scoot),
      reaching: eased(ratio / PLANT) * (1 - lifted),
      platform: lifted * (1 - eased((ratio - RECEIVE) / ease)),
    };
  };
}
