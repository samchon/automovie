import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrossingVault,
} from "@automovie/interface";

import type { AutoMovieMotionHumanCrossing } from "../../authoring/AutoMovieMotionHumanCrossing";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { planNamedCrossing } from "./planNamedCrossing";

/** Lower the named step vault's fitted plan to an authoring base. */
export function prepareCrossingVault(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossingVault>,
): AutoMovieMotionHumanCrossing.IPreparedVault {
  const motion: IHumanPlan = planHumanAction(planNamedCrossing(context), context);
  return { end: motion.end, base: prepareHumanPlan(motion) };
}
