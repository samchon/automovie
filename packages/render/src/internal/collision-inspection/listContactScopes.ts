import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { IContactScope } from "./IContactScope";
import { beforeAllowanceEnd } from "./beforeAllowanceEnd";
import { isPairAllowance } from "./isPairAllowance";

/** List the allowances of a pair that are active at a second, in the order of the pair. */
export function listContactScopes(
  allowances: readonly IAutoMovieSceneCollision.IAllowance[],
  seconds: number,
  pair: Pick<IAutoMovieSceneCollision.IFinding, "first" | "second">,
): readonly IContactScope[] {
  return allowances
    .filter(
      (entry: IAutoMovieSceneCollision.IAllowance): boolean =>
        seconds >= entry.startSeconds &&
        beforeAllowanceEnd(entry, seconds) &&
        isPairAllowance(entry, pair.first, pair.second),
    )
    .map((entry: IAutoMovieSceneCollision.IAllowance): IContactScope => {
      const ordered: boolean = entry.first === pair.first;
      return {
        first: ordered ? entry.firstJoints : entry.secondJoints,
        second: ordered ? entry.secondJoints : entry.firstJoints,
        maxPenetration: entry.maxPenetration,
      };
    });
}
