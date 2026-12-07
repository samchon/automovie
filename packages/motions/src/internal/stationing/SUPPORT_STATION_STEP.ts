import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";

/**
 * The film grid a stationary interval checks its stations on, seconds: half
 * the arm trajectory's step.
 */
export const SUPPORT_STATION_STEP: number = HUMAN_ARM_TRAJECTORY_STEP / 2;
