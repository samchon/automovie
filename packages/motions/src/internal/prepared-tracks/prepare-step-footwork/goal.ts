import type { IAutoMovieMotionHumanPosture, AutoMovieHumanSide, IAutoMovieHumanLimbGoal } from "@automovie/interface";
import type { IHumanLimbKey } from "../IHumanLimbKey";

export function goal(
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): IHumanLimbKey["goal"] {
  const value: IAutoMovieHumanLimbGoal = posture.limbs[`${side}Leg`]!;
  return { ...value, rotation: value.rotation!, reach: "exact" };
}
