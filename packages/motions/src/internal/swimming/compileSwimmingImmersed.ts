import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The admitted immersed support held over its own clock as a swim. */
export const compileSwimmingImmersed: ReturnType<typeof compileFittedSteps<"immersed">> =
  compileFittedSteps("immersed", { family: "swim" });
