import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Once the native writer supplies the arm, read its base and acquired grip.
 */
export function prepareUnderTool(
  base: IAutoMovieMotionHumanActionPlan.Read,
  side: AutoMovieHumanSide,
  fingers: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanActionPlan.Read {
  type Limbs = IAutoMovieMotionHumanPosture["limbs"];
  const without: (limbs: Limbs) => Limbs =
    side === "left"
      ? ({ leftArm: _arm, ...rest }) => rest
      : ({ rightArm: _arm, ...rest }) => rest;
  return (...args) => {
    const posture: IAutoMovieMotionHumanPosture = base(...args);
    return {
      ...posture,
      limbs: without(posture.limbs),
      joints: { ...posture.joints, ...fingers },
    };
  };
}
