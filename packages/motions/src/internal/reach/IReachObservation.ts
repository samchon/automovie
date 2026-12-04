import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionFrameTarget, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IObservedReachFit } from "./IObservedReachFit";

/** The entry observation for fitting and the matching target for playback. */
export interface IReachObservation {
  nominal: IAutoMovieMotionHumanActionContext;
  target: IAutoMovieMotionFrameTarget;
  reference: IAutoMovieRigidTransform;
  fit?: IObservedReachFit;
}
