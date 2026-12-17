import { compileFittedSteps } from "../../motion-compiler/composition/compileFittedSteps";

/** The seated fit and the machine drive share the articulation clock; a partial fit keeps its drive. */
export const compileMachineRide: ReturnType<typeof compileFittedSteps<"drivenRide">> =
  compileFittedSteps("drivenRide", {});
