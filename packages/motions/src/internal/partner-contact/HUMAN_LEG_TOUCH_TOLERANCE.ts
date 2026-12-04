import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/**
 * The place tolerance the balance shift and the knee's placement settle to,
 * metres: the limb solver's own (`HUMAN_ARM_TRAJECTORY_TOLERANCE`, a
 * millimetre).
 */
export const HUMAN_LEG_TOUCH_TOLERANCE: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
