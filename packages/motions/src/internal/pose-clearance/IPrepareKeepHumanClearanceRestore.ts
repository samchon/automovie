import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IExternalSubject } from "./IExternalSubject";
import type { IPrepareKeepHumanClearanceRestored as IRestored } from "./IPrepareKeepHumanClearanceRestored";
import type { IPrepareKeepHumanClearanceStopped as IStopped } from "./IPrepareKeepHumanClearanceStopped";

/**
 * Restores every pair of a posture, against the other entities' shapes at its
 * second.
 */
export type IPrepareKeepHumanClearanceRestore = (
  external: readonly (readonly (IExternalSubject | undefined)[])[],
  posture: IAutoMovieMotionHumanPosture,
) => IRestored | IStopped;
