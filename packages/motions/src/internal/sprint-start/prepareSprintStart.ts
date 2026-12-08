import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { ATHLETICS_ACTION_NAME } from "./ATHLETICS_ACTION_NAME";
import { SPRINT_START_INTERRUPTS } from "./SPRINT_START_INTERRUPTS";
import { planSprintStart } from "./planSprintStart";

/**
 * Prepare the sprint set and the optional drive away from the blocks.
 *
 * Refuse a negative hold, a nonpositive drive or a named pair of blocks that
 * cannot support the requested foot placement.
 */
export function prepareSprintStart(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams>,
): IAutoMovieMotionHumanPrepared {
  const start: ReturnType<typeof planHumanAction> = planHumanAction(
    planSprintStart(context),
    context,
  );
  const phases: IAutoMovieMotionHumanPhases<"sprintStart" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "sprintStart", length: start.end, fixed: true, event: false },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: prepareHumanPlan(start),
    parts: [],
    family: ATHLETICS_ACTION_NAME,
    interrupts: SPRINT_START_INTERRUPTS,
    ...(start.decisive === undefined ? {} : { decisive: start.decisive }),
  });
}
