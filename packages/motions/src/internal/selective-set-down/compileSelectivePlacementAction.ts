import { prepareActionSummary } from "../action-preparation/prepareActionSummary";
import { compileMotionAction } from "../motion-compiler/composition/compileMotionAction";

/**
 * The staged placement's retained grip, transport and release played over
 * its own phase clock. Each occurrence binds its own cut table.
 */
export const compileSelectivePlacementAction: ReturnType<typeof compileMotionAction<"selectivePlacement">> =
  compileMotionAction("selectivePlacement", prepareActionSummary);
