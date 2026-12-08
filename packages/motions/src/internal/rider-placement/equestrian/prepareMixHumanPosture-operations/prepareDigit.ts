import type { IAutoMovieHumanDigitGoal } from "@automovie/interface";

import { prepareMove } from "./prepareMove";

/**
 * A digit goal both postures set, moved by the weight; the one that is set where
 * only one of them sets it.
 */
export function prepareDigit(
  a: IAutoMovieHumanDigitGoal | undefined,
  b: IAutoMovieHumanDigitGoal | undefined,
): (weight: number) => IAutoMovieHumanDigitGoal | undefined {
  if (a === undefined || b === undefined)
    return (): IAutoMovieHumanDigitGoal | undefined => a ?? b;
  const point = prepareMove(a.point, b.point);
  return (weight: number): IAutoMovieHumanDigitGoal => ({
    ...a,
    point: point(weight),
  });
}
