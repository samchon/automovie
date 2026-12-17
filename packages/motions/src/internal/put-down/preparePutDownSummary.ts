import { compileMotionSummary } from "../motion-compiler/composition/compileMotionSummary";

/** Both placement paths publish their ordered parts over the same carrier. */
export const preparePutDownSummary: ReturnType<typeof compileMotionSummary> =
  compileMotionSummary("tail", { family: "putDown", overlay: true });
