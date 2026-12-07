import type { IWalkPostureReached } from "../../locomotion/IWalkPostureReached";
import type { IWalkStepFootScheduled } from "../../walk-step-schedule/IWalkStepFootScheduled";
import { type IWalkReachGround } from "../IWalkReachGround";

/**
 * A foot as reached under a settled pelvis, where the legs ask it.
 */
export type IReach = (
  settled: IWalkReachGround,
  foot: IWalkStepFootScheduled,
) => IWalkPostureReached;
