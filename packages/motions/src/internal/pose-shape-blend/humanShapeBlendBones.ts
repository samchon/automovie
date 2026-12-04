import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

function bonesOf(
  from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
): AutoMovieHumanoidBone[] {
  return Object.keys({ ...from, ...to }) as AutoMovieHumanoidBone[];
}

export { bonesOf as humanShapeBlendBones };
