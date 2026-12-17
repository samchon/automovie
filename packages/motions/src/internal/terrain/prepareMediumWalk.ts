import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The medium-adapted walk sets the travel clock and arrives only on an admitted route. */
export const prepareMediumWalk: ReturnType<typeof compileFittedSteps<"locomote">> =
  compileFittedSteps("locomote", { family: "mediumWalk", decisive: "arrived" });
