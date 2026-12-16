import { compileMotionAction } from "../motion-compiler/composition/compileMotionAction";
import { compileMotionSummary } from "../motion-compiler/composition/compileMotionSummary";

/**
 * The pickup's grip, lift and carry played over its carrier.
 * Each occurrence binds its own cut table.
 */
export const compilePickUpAction: ReturnType<typeof compileMotionAction<"pickUp">> =
  compileMotionAction("pickUp", compileMotionSummary("tail", { family: "pickUp", overlay: true }));
