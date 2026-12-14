import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanLimbKey } from "../IHumanLimbKey";

/** A fastening key before the arm's roll is selected. */
export interface IHumanPinchKey extends IHumanLimbKey {
  /** The entry shoulder in world metres, fixed while the grasp turns. */
  shoulder: IAutoMovieVector3;
}
