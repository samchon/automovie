import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ArmFitInput } from "../../arm-pose-planning/ArmFitInput";

/** A seated palm placement before the crossing arm opens. */
export interface IMountPalmStation {
  input: ArmFitInput;
  seated: IAutoMovieMotionHumanPosture;
}
