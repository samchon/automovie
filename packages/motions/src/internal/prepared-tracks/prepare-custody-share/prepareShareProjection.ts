import type { AutoMovieHumanLimb, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { prepareProjectHumanLimb } from "../../arm-pose-planning/prepareProjectHumanLimb";
import type { HumanLimbFitPolicy } from "../../limb-chain-placement/HumanLimbFitPolicy";

/**
 * A coordinated reach tries several grips and crouches on one prepared rig.
 * Share only the arm's world-space solver and obstacle geometry. Each track
 * owns its endpoint cache and each solve supplies its own pose and trials.
 */
export function prepareShareProjection(
  body: IAutoMovieMotionHumanBody,
): typeof prepareProjectHumanLimb {
  type Project = ReturnType<typeof prepareProjectHumanLimb>;
  const arms: Partial<Record<"leftArm" | "rightArm", Project>> = {};
  return (
    owner: IAutoMovieMotionHumanBody,
    limb: AutoMovieHumanLimb,
    policy: HumanLimbFitPolicy = "ordinary",
  ): Project => {
    if (owner !== body || policy !== "key" || (limb !== "leftArm" && limb !== "rightArm"))
      return prepareProjectHumanLimb(owner, limb, policy);
    arms[limb] ??= prepareProjectHumanLimb(body, limb, policy);
    return arms[limb];
  };
}
