import { compileMotionAction } from "../motion-compiler/composition/compileMotionAction";
import { compileMotionSummary } from "../motion-compiler/composition/compileMotionSummary";
import { HUMAN_TOUCH_OVERLAY } from "./HUMAN_TOUCH_OVERLAY";

/**
 * The touch's contact phrase and arm parts played over its carrier.
 * Each occurrence binds its own repetition seconds.
 */
export const compileHumanTouch: ReturnType<typeof compileMotionAction<"touch">> =
  compileMotionAction(
    "touch",
    compileMotionSummary("tail", {
      family: "touch",
      overlay: HUMAN_TOUCH_OVERLAY,
    }),
  );
