import { compileMotionAction } from "../motion-compiler/composition/compileMotionAction";
import { preparePutDownSummary } from "./preparePutDownSummary";

/**
 * The placement's socket approach and release played over its carrier.
 * Each occurrence binds its own cut table.
 */
export const compilePutDownAction: ReturnType<typeof compileMotionAction<"putDown">> =
  compileMotionAction("putDown", preparePutDownSummary);
