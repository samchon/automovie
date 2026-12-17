import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The transition seat keeps its phase events and opens its cuts only on a fitted seat. */
export const prepareSeatTransition: ReturnType<typeof compileFittedSteps<"seatTransition">> =
  compileFittedSteps("seatTransition", {});
