import type { AutoMovieHumanLimb, IAutoMovieMotionHumanBody, IAutoMoviePose, IAutoMovieSeededChainFit } from "@automovie/interface";

import { prepareProjectHumanLimb } from "../../arm-pose-planning/prepareProjectHumanLimb";
import type { HumanLimbFitPolicy } from "../../limb-chain-placement/HumanLimbFitPolicy";
import type { IHumanLimbTrials } from "../../limb-chain-placement/IHumanLimbTrials";

/**
 * A coordinated reach tries several grips and crouches on one prepared rig.
 * Share only the arm's world-space solver and obstacle geometry. Each track
 * owns its endpoint cache. Only poses assembled by this recourse can
 * share the source geometry across grips. No solved pose survives here.
 */
export function prepareShareProjection(
  body: IAutoMovieMotionHumanBody,
  owned?: WeakSet<IAutoMoviePose>,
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
    arms[limb] ??= bind(prepareProjectHumanLimb(body, limb, policy));
    return arms[limb];
  };

  function bind(project: Project): Project {
    if (owned === undefined) return project;
    const poses: WeakSet<IAutoMoviePose> = owned;
    const trials: WeakMap<IAutoMoviePose, IHumanLimbTrials> = new WeakMap();
    const free: readonly [] = [];
    return (...args: Parameters<Project>): IAutoMovieSeededChainFit => {
      const [pose, goal, placed, rival, near, supplied]: Parameters<Project> = args;
      if (supplied !== undefined || near !== undefined || rival !== undefined ||
          placed.length !== 0 || !poses.has(pose))
        return project(...args);
      let source: IHumanLimbTrials | undefined = trials.get(pose);
      if (source === undefined) {
        source = {};
        trials.set(pose, source);
      }
      return project(pose, goal, free, undefined, undefined, source);
    };
  }
}
