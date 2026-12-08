import type { ISkinPosePosition } from "./ISkinPosePosition";

/** A morph target a cached pose was computed with, and its influence. */
export interface ISkinPoseMorph extends ISkinPosePosition {
  /** The target's influence when read. */
  weight: number;
}
