import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { WALL_RUN_HUMAN_WALL_RUN_HANGING as HANGING } from "./WALL_RUN_HUMAN_WALL_RUN_HANGING";

/**
 * The cat hang: hanging from the top with both feet drawn up onto the face
 * (provisional angles, degrees).
 */
export const WALL_RUN_HUMAN_WALL_RUN_CAT: IAutoMovieMotionHumanLieDown.IPose = {
  ...HANGING,
  joints: {
    ...HANGING.joints,
    leftUpperLeg: [70, 10, 0],
    rightUpperLeg: [70, 10, 0],
    leftLowerLeg: [90, 0, 0],
    rightLowerLeg: [90, 0, 0],
  },
};
