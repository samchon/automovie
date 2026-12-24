import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { samePlainValue } from "../scene-assembly/samePlainValue";

/** Whether two readings of a layer hold the same parts in the same places. */
export function samePlacedParts(
  first: readonly IAutoMovieSceneCollision.IPart[] | undefined,
  second: readonly IAutoMovieSceneCollision.IPart[],
): boolean {
  return (
    first?.length === second.length &&
    second.every((part, i): boolean => part === first[i] || samePlainValue(part, first[i]))
  );
}
