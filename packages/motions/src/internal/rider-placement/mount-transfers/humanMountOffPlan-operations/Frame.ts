import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { Frame2 } from "./Frame2";

/**
 * Where the pelvis is at an instant of getting off: the root, the heading, the
 * pelvis pitch and the set joints.
 */
export type Frame = Pick<IAutoMovieMotionHumanPosture, Frame2>;
