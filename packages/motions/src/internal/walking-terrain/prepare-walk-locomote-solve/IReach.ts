import type { IWalkPostureReached } from "../../locomotion/IWalkPostureReached";
import { type IWalkReachGround } from "../IWalkReachGround";
import type { IWalkStepFootScheduled } from "../../walk-step-schedule/IWalkStepFootScheduled";

/**
 * A foot as reached under a settled pelvis, where the legs ask it.
 */
export type IReach = (
  settled: IWalkReachGround,
  foot: IWalkStepFootScheduled,
) => IWalkPostureReached;
