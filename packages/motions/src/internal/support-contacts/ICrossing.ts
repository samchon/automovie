import type { IAutoMovieVector3 } from "@automovie/interface";

import { type ISupportTrajectoryCrossing } from "../locomotion/ISupportTrajectoryCrossing";
import type { IFoot } from "./IFoot";
import { prepareSupportContactSwing } from "./prepareSupportContactSwing";

/**
 * A stepping limb's move: where it leaves and where it sets down, its swing,
 * its foot when it is one, and whether it clears the floor at both ends.
 */
export interface ICrossing extends ISupportTrajectoryCrossing {
  old: IAutoMovieVector3 | null;
  onto: IAutoMovieVector3 | null;
  foot: IFoot | undefined;
  swing: ReturnType<typeof prepareSupportContactSwing>;
  cleared: boolean;
}
