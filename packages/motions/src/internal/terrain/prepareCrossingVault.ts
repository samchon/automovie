import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrossingVault,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanCrossing } from "../../authoring/AutoMovieMotionHumanCrossing";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { planNamedCrossing } from "./planNamedCrossing";

/** Lower the named step vault's fitted plan to an authoring base. */
export function prepareCrossingVault(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossingVault>,
): IAutoMovieResult<
  AutoMovieMotionHumanCrossing.IPreparedVault,
  IAutoMovieMotionError,
  AutoMovieMotionHumanCrossing.IPreparedVault | null
> {
  const planned: ReturnType<typeof planNamedCrossing> = planNamedCrossing(context);
  if (!planned.success && planned.value === null)
    return { ...planned, value: null };
  const motion: IHumanPlan = planHumanAction(planned.value!, context);
  return { ...planned, value: { end: motion.end, base: prepareHumanPlan(motion) } };
}
