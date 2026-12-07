import { AutoMovieEngineQuaternion } from "@automovie/engine";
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
  const first = a?.turn ?? AutoMovieEngineQuaternion.identity();
  const second = b?.turn ?? AutoMovieEngineQuaternion.identity();
  const turn = AutoMovieEngineQuaternion.prepareSlerp(first, second);
  return (weight: number): IAutoMovieHumanPostureRotation => ({
    about: about(weight),
    turn: turn(weight),
  });
}
