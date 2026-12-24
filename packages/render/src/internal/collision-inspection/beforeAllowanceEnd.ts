import type { IAutoMovieSceneCollision } from "@automovie/interface";

/** Only the outgoing owner of a terminal sample includes its closing instant. */
export function beforeAllowanceEnd(
  entry: IAutoMovieSceneCollision.IAllowance,
  second: number,
): boolean {
  return second < entry.endSeconds ||
    (entry.endInclusive === true &&
    second === entry.endSeconds);
}
