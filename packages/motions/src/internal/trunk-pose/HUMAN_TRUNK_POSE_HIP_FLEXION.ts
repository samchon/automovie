import { AutoMovieCoreDefaultHumanoidRom } from "@automovie/core";

import { HUMAN_TRUNK_POSE_HIP_MARGIN } from "./HUMAN_TRUNK_POSE_HIP_MARGIN";

/**
 * The hip flexion a forward-tilted pelvis leaves room for, degrees:
 * `HIP_MARGIN` short of the hip's flexion range in `AutoMovieCoreDefaultHumanoidRom`.
 */
export const HUMAN_TRUNK_POSE_HIP_FLEXION: number =
  AutoMovieCoreDefaultHumanoidRom.leftUpperLeg!.flexion!.max -
    HUMAN_TRUNK_POSE_HIP_MARGIN;
