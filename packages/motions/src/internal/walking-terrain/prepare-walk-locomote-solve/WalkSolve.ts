import type { IWalkPostureSettled } from "../../locomotion/IWalkPostureSettled";

export type WalkSolve = (
  t: number,
  phase: number,
  amount: number,
  film?: number,
) => IWalkPostureSettled;
