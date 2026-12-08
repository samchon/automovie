import { JOINT_ORBIT_WEIGHTS } from "./JOINT_ORBIT_WEIGHTS";

export const JOINT_ORBIT_RATIOS: readonly number[] = JOINT_ORBIT_WEIGHTS.slice(1).map(
  (_weight: readonly [number, number], i: number): number =>
    (i + 1) / JOINT_ORBIT_WEIGHTS.length,
);
