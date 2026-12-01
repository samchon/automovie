import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePlantChain,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "./HUMAN_POSTURE_LIMBS";
import { humanLimbChain } from "./humanLimbChain";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Select world limb fits needed by explicit bone observations. All directly
 * authored joints are already clamped/admitted by the caller. Any requested arm
 * solve, attached/reference/external goal or digit context keeps the complete
 * original fit request.
 */
export function selectHumanPostureGoals(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  requested: readonly AutoMovieHumanoidBone[],
): IAutoMovieMotionHumanPosture["limbs"] {
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
  if (posture.digits !== undefined) return limbs;
  for (const limb of HUMAN_POSTURE_LIMBS) {
    const goal: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
    if (goal !== undefined && !simple(goal, limb.endsWith("Leg"))) return limbs;
  }
  const ancestors: AutoMovieHumanoidBone[] = [];
  for (const bone of requested) {
    let current: AutoMovieHumanoidBone | null | undefined = bone;
    while (
      current !== undefined &&
      current !== null &&
      !ancestors.includes(current)
    ) {
      if (!ancestors.includes(current)) ancestors.push(current);
      current = body.bones[AutoMovieEngineBoneIndex[current]]?.parent;
    }
  }
  const selected: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const limb of HUMAN_POSTURE_LIMBS) {
    const goal: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
    if (goal === undefined) continue;
    const chain: IAutoMoviePlantChain = humanLimbChain(limb);
    const changed: AutoMovieHumanoidBone[] = [
      chain.upper,
      chain.lower,
      chain.effector,
    ];
    if (
      limb.endsWith("Leg") &&
      goal.contact !== undefined &&
      goal.rotation !== undefined
    )
      changed.push(limb === "leftLeg" ? "leftToes" : "rightToes");
    if (
      !changed.some((bone: AutoMovieHumanoidBone): boolean =>
        ancestors.includes(bone),
      )
    )
      continue;
    if (limb.endsWith("Arm")) return limbs;
    selected[limb] = goal;
  }
  return selected;
}

/*
 * Admit only the fields whose free-world independence the selector proves.
 */
function simple(goal: IAutoMovieHumanLimbGoal, leg: boolean): boolean {
  return (
    goal.elbow === undefined &&
    goal.limits === undefined &&
    goal.on === undefined &&
    goal.reference === undefined &&
    goal.seed === undefined &&
    goal.clear === undefined &&
    goal.clearExternal === undefined &&
    goal.rests === undefined &&
    goal.restsOwn === undefined &&
    goal.clearanceOn === undefined &&
    (leg || (goal.contact === undefined && goal.planted === undefined))
  );
}
