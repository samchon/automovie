import { compileMeasuredSwim } from "./compileMeasuredSwim";

/** The measured in-place stroke fitted as the base over its own surface phase. */
export const compileSurfaceSwimInPlace: ReturnType<typeof compileMeasuredSwim<"surface">> =
  compileMeasuredSwim("surface");
