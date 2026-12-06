import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The sit's posture at a second since its start, its legs, root and trunk as
 * it lowers them; its arm goal on the side read is not read.
 */
export type Posture = (t: number) => IAutoMovieMotionHumanPosture;
