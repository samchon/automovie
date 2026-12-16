import { compileMotionAction } from "../motion-compiler/composition/compileMotionAction";
import { preparePutDownSummary } from "./preparePutDownSummary";

/**
 * The placement through a receptacle's opening, played over its carrier.
 * Each occurrence binds its own cut table.
 */
export const compilePutDownApertureAction: ReturnType<typeof compileMotionAction<"putDownAperture">> =
  compileMotionAction("putDownAperture", preparePutDownSummary);
