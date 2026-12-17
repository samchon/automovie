import { AutoMovieCoreDefaultHumanoidRom } from "@automovie/core";

import { HUMAN_TRUNK_POSE_RHYTHM } from "../compose/HUMAN_TRUNK_POSE_RHYTHM";
import { humanTrunkPoseFlexionLimit } from "./humanTrunkPoseFlexionLimit";

/**
 * The farthest a knee crouch's trunk inclines when the folded thighs leave
 * the pelvis no room: the lumbar joint's flexion range, scaled up by the
 * thoracic share the rhythm adds to it, degrees.
 */
export function humanTrunkPoseKneeInclineReach(): number {
  return (
    (humanTrunkPoseFlexionLimit(AutoMovieCoreDefaultHumanoidRom.spine) *
      (HUMAN_TRUNK_POSE_RHYTHM.lumbar +
      HUMAN_TRUNK_POSE_RHYTHM.thorax)) /
      HUMAN_TRUNK_POSE_RHYTHM.lumbar
  );
}
