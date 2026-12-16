import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The supported stances set the clock and free each hand they do not bear on. */
export const prepareTerrainSupport: ReturnType<typeof compileFittedSteps<"support">> =
  compileFittedSteps("support", { family: "support" });
