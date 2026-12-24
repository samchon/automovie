import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import { beforeAllowanceEnd } from "./beforeAllowanceEnd";

/**
 * The allowed depth of a witness on one part's surface: the tightest named
 * window active now for the pair whose scope admits the joint labelling the
 * witness on each side, or zero when none does. An unlabelled side meets only
 * windows that leave it unscoped.
 */
export function allowanceLaw(
  allowances: readonly IAutoMovieSceneCollision.IAllowance[],
  seconds: number,
  pair: Pick<IAutoMovieSceneCollision.IFinding, "first" | "second">,
): IFindCollisionWitnessProps["allowance"] {
  const active: IAutoMovieSceneCollision.IAllowance[] = allowances.filter(
    (entry: IAutoMovieSceneCollision.IAllowance): boolean =>
      seconds >= entry.startSeconds &&
      beforeAllowanceEnd(entry, seconds) &&
      ((entry.first === pair.first && entry.second === pair.second) ||
        (entry.first === pair.second && entry.second === pair.first)),
  );
  function admits(
    scope: readonly string[] | undefined,
    joint: string | undefined,
  ): boolean {
    return (
      scope === undefined || (joint !== undefined && scope.includes(joint))
    );
  }
  return (
    mover: string,
    moverJoint: string | undefined,
    holderJoint: string | undefined,
  ): number => {
    let limit: number | null = null;
    for (const entry of active) {
      const moverScope: readonly string[] | undefined =
        entry.first === mover ? entry.firstJoints : entry.secondJoints;
      const holderScope: readonly string[] | undefined =
        entry.first === mover ? entry.secondJoints : entry.firstJoints;
      if (!admits(moverScope, moverJoint) || !admits(holderScope, holderJoint))
        continue;
      limit =
        limit === null
          ? entry.maxPenetration
          : Math.min(limit, entry.maxPenetration);
    }
    return limit ?? 0;
  };
}
