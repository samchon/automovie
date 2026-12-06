import { AutoMovieEngineMotionChain } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanChainPrepared } from "../limb-chain-placement/IHumanChainPrepared";
import { prepareHumanChainPlace } from "../body-kinematics/prepareHumanChainPlace";
import { prepareHumanChainWrite } from "../limb-chain-placement/prepareHumanChainWrite";
import type { IMeasuredPart } from "./IMeasuredPart";

/**
 * A kept part: its chain of free joints and, for a leg, whether a posture's
 * goal holds it.
 */
export interface IPrepareKeepHumanClearanceKeptChain extends IMeasuredPart {
  prepared: IHumanChainPrepared;
  place: ReturnType<typeof prepareHumanChainPlace>;
  reach: () => ReturnType<typeof AutoMovieEngineMotionChain.prepareReach>;
  write: ReturnType<typeof prepareHumanChainWrite>;
  held: (posture: IAutoMovieMotionHumanPosture) => boolean;
}
