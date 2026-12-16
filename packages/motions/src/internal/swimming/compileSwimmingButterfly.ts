import { compileMeasuredSwim } from "../surface-swim/compileMeasuredSwim";

/** The measured butterfly fitted as the base over its own stroke phase. */
export const compileSwimmingButterfly: ReturnType<typeof compileMeasuredSwim<"stroke">> =
  compileMeasuredSwim("stroke");
