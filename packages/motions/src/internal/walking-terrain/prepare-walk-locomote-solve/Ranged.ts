import type {
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type IPrepareWalkReachSwingReached } from "../../locomotion/IPrepareWalkReachSwingReached";
import { type IWalkReachGround } from "../IWalkReachGround";

/**
 * A leg's swing kept inside its ranges under a settled pelvis.
 */
export type Ranged = (
  settled: IWalkReachGround,
  foot: IAutoMovieMotionHumanWalkFoot.IFoot,
  ratio?: number,
  leaving?: IAutoMovieVector3,
  given?: number,
  flexion?: number,
) => IPrepareWalkReachSwingReached;
