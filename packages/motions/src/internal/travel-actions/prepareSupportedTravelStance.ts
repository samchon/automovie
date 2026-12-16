import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The admitted travel support alone carries the act and keeps its settled pose for a following stand. */
export const prepareSupportedTravelStance: ReturnType<typeof compileFittedSteps<"walk">> =
  compileFittedSteps("walk", {});
