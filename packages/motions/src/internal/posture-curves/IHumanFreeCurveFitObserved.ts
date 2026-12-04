import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * The bones a curve observes for one set of leg goals, and the rig's bound
 * demand of them.
 */
export interface IHumanFreeCurveFitObserved {
  /*
   * The legs' hip, knee and ankle bones.
   */
  names: readonly AutoMovieHumanoidBone[];

  /*
   * Those bones of a pose, read through the bound demand.
   */
  read: IHumanPoseBones;
}
