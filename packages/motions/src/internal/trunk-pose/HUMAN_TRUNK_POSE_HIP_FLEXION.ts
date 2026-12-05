import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";

/**
 * How far short of the hip's flexion range a tilted pelvis stops, degrees
 * (provisional: a margin off the joint's end stop, read from no measured
 * source).
 */
const HUMAN_TRUNK_POSE_HIP_MARGIN: number = 10;

/**
 * The hip flexion a forward-tilted pelvis leaves room for, degrees:
 * `HIP_MARGIN` short of the hip's flexion range in `AutoMovieEngineDefaultHumanoidRom`.
 */
export const HUMAN_TRUNK_POSE_HIP_FLEXION: number =
  AutoMovieEngineDefaultHumanoidRom.leftUpperLeg!.flexion!.max - HUMAN_TRUNK_POSE_HIP_MARGIN;
