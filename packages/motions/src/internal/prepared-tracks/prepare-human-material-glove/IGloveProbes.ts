import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanGloveProbe } from "../../glove-fit/IHumanGloveProbe";

/** The glove probes and the one placement of every bone they mount on. */
export interface IGloveProbes {
  probes: IHumanGloveProbe[];

  /** Each probe's bone frame, in one composition per posture. */
  place(posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform[];
}
