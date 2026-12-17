import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** Seat the fitted entry over its own clock, leaving the arms to an overlay. */
export const prepareCarEntry: ReturnType<typeof compileFittedSteps<"carEntry">> =
  compileFittedSteps("carEntry", {
    decisive: "seated",
    interrupts: {},
    yields: ["leftHand", "rightHand", "leftArm", "rightArm"],
  });
