import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

export function humanShapeBlendBones(
  from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
): AutoMovieHumanoidBone[] {
  return Object.keys({ ...from, ...to }) as AutoMovieHumanoidBone[];
}
