import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** A surface stroke fits its own clock and ends immersed; the occurrence binds the swim cuts. */
export const compileSurfaceSwim: ReturnType<typeof compileFittedSteps<"surfaceSwim">> =
  compileFittedSteps("surfaceSwim", { family: "swim" });
