import { HUMAN_ARM_ELBOW_PROBE } from "../../internal/arm-contact/surface/HUMAN_ARM_ELBOW_PROBE";
import { HUMAN_ARM_TIP_PROBE } from "../../internal/arm-contact/surface/HUMAN_ARM_TIP_PROBE";
import { HUMAN_ARM_WRIST_PROBE } from "../../internal/arm-contact/surface/HUMAN_ARM_WRIST_PROBE";

/*
 * The probes whose speed is bounded: the elbow, the wrist and the fingertips.
 */
export const HUMAN_ARM_TRAJECTORY_SPEED: readonly number[] = [
  HUMAN_ARM_ELBOW_PROBE,
  HUMAN_ARM_WRIST_PROBE,
  HUMAN_ARM_TIP_PROBE,
];
