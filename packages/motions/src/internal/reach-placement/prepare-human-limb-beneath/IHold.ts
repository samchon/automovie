import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import type { IHumanLimbBeneath } from "../IHumanLimbBeneath";

/** A track that may hold the limb. */
export interface IHold {
  track:
    | IAutoMovieMotionHumanPreparedLimb
    | IAutoMovieMotionHumanPreparedPosture;

  /** Whether it holds the limb at a second of its window. */
  held: (t: number) => boolean;

  /** What it holds the limb by. */
  beneath: IHumanLimbBeneath;
}
