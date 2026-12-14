import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieHumanPostureRotation } from "@automovie/interface";

import { prepareMove } from "./prepareMove";

/**
 * A whole-body turn between two.
 */
export function prepareRotation(
  a: IAutoMovieHumanPostureRotation | undefined,
  b: IAutoMovieHumanPostureRotation | undefined,
): ((weight: number) => IAutoMovieHumanPostureRotation) | undefined {
  if (a === undefined && b === undefined) return undefined;
  const about = prepareMove((a ?? b)!.about, (b ?? a)!.about);
  const first = a?.turn ?? AutoMovieCoreQuaternion.identity();
  const second = b?.turn ?? AutoMovieCoreQuaternion.identity();
  const turn = AutoMovieCoreQuaternion.prepareSlerp(first, second);
  return (weight: number): IAutoMovieHumanPostureRotation => ({
    about: about(weight),
    turn: turn(weight),
  });
}
