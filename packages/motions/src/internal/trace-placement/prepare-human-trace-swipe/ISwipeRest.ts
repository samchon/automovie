import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";

export interface ISwipeRest {
  posture: IAutoMovieMotionHumanPosture;
  key: IHumanLimbKey;
}
