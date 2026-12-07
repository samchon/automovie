import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../IHumanLimbKey";

/** A side's exact leg goal in a posture. */
export function goal(
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): IHumanLimbKey["goal"] {
  const value: IAutoMovieHumanLimbGoal = posture.limbs[`${side}Leg`]!;
  return { ...value, rotation: value.rotation!, reach: "exact" };
}
