import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkReachStance } from "../../locomotion/IWalkReachStance";

export interface IExactGround {
  lowering: number;
  stance(side: AutoMovieHumanSide): IWalkReachStance;
}
