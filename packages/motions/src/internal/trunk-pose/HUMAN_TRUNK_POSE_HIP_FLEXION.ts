import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";

import { HUMAN_TRUNK_POSE_HIP_MARGIN } from "./HUMAN_TRUNK_POSE_HIP_MARGIN";

/**
 * The hip flexion a forward-tilted pelvis leaves room for, degrees:
 * `HIP_MARGIN` short of the hip's flexion range in `AutoMovieEngineDefaultHumanoidRom`.
 */
export const HUMAN_TRUNK_POSE_HIP_FLEXION: number =
  AutoMovieEngineDefaultHumanoidRom.leftUpperLeg!.flexion!.max - HUMAN_TRUNK_POSE_HIP_MARGIN;
