import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkLocomoteGroundScheduledFeet as Feet } from "../IWalkLocomoteGroundScheduledFeet";
import { type IWalkReachGround } from "../IWalkReachGround";
import type { WalkLocomoteGroundHips as Hips } from "../WalkLocomoteGroundHips";

/**
 * The pelvis settled at a second, from the scheduled feet, how much the body is
 * walking there and the pelvis's joint angles there.
 */
export type IGround = (
  t: number,
  feet: Feet,
  amount: number,
  hips: Hips,
  root: IAutoMovieVector3,
) => IWalkReachGround;
