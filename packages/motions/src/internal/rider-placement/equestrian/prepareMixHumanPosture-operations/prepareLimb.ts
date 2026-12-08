import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { prepareMove } from "./prepareMove";

/**
 * A limb goal both postures set, moved by the weight; the one that is set where
 * only one of them sets it.
 */
export function prepareLimb(
  a: IAutoMovieHumanLimbGoal | undefined,
  b: IAutoMovieHumanLimbGoal | undefined,
): (weight: number) => IAutoMovieHumanLimbGoal | undefined {
  if (a === undefined || b === undefined)
    return (): IAutoMovieHumanLimbGoal | undefined => a ?? b;
  const point = prepareMove(a.point, b.point);
  const bend = prepareMove(a.bend, b.bend);
  return (weight: number): IAutoMovieHumanLimbGoal => ({
    ...a,
    point: point(weight),
    bend: bend(weight),
  });
}
