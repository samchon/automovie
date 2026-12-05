import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPutDownPlacement,
} from "@automovie/interface";

import { prepareHumanCustodyDemands } from "./prepareHumanCustodyDemands";

/**
 * What a placement asks of the grip taken earlier, as the look-ahead reads
 * it: a free placement at an authored resting attitude asks the grip to lay
 * the prop at it (`preparePutDownRestingDemand`); a socket mount through the
 * prop's own socket asks both sockets aligned, read on a rigid receiver at
 * the earlier action's start. A receiver driven by an authored track is fitted
 * when its placement starts, so it asks nothing ahead; nor does a grip of
 * another prop or hand.
 */
export function humanCustodyDemands(
  ahead: IAutoMovieMotionHumanActionLaw.IAhead<IAutoMovieMotionHumanPutDownPlacement>,
): readonly IAutoMovieMotionHumanActionLaw.IDemand[] {
  if (
    ahead.grip.prop !== ahead.params.prop ||
    ahead.grip.side !== (ahead.params.hand ?? "right")
  )
    return [];
  return (
    prepareHumanCustodyDemands({ ...ahead, offset: ahead.time }, ahead.params)?.(
      ahead.grip,
    ) ?? []
  );
}
