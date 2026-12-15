import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionTargetPerson,
} from "@automovie/interface";

import type { IHumanReachPartnerClearance } from "./IHumanReachPartnerClearance";
import { prepareHumanReachPartnerClearance } from "./prepareHumanReachPartnerClearance";

/**
 * Share the placed partner across one touch's alternative arm paths.
 *
 * Only the reaching arm and its underlying posture vary within this search.
 * A fresh preparation, including a tempo change, owns a new reader. Each
 * alternative still resolves the performer and reads its own goals.
 */
export function prepareHumanReachPartnerTrials(
  base: IAutoMovieMotionHumanActionContext,
  region: IAutoMovieMotionTargetPerson["region"],
): typeof prepareHumanReachPartnerClearance {
  let bound: IAutoMovieMotionHumanPerformerReader | undefined;
  let prepare: IAutoMovieMotionHumanPerformerReader["prepareBones"] | undefined;
  let body: IAutoMovieMotionHumanPerformerReader["body"] | undefined;
  let clearance: IHumanReachPartnerClearance | undefined;
  const offset: number = base.offset;
  const own: IAutoMovieMotionHumanActionContext["body"] = base.body;
  return (
    context: IAutoMovieMotionHumanActionContext,
    partner: IAutoMovieMotionHumanPerformerReader,
    target: IAutoMovieMotionTargetPerson["region"] | undefined,
  ): IHumanReachPartnerClearance => {
    if (context.offset !== offset || context.body !== own || target !== region)
      return prepareHumanReachPartnerClearance(context, partner, target);
    if (clearance === undefined || bound !== partner ||
        prepare !== partner.prepareBones || body !== partner.body) {
      clearance = prepareHumanReachPartnerClearance(context, partner, region);
      bound = partner;
      prepare = partner.prepareBones;
      body = partner.body;
    }
    return clearance;
  };
}
