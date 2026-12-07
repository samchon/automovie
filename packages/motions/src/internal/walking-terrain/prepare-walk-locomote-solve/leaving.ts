import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type IWalkReachGround } from "../IWalkReachGround";
import type { Ranged } from "./Ranged";

/**
 * A running swing's departure excess: how far its leg's reach moves the stance
 * it leaves, world metres.
 */
export function leaving(
  ranged: Ranged,
  settled: IWalkReachGround,
  departure: IAutoMovieMotionHumanWalkFoot.IFoot,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    ranged(settled, departure).ankle,
    departure.placement.ankle,
  );
}
