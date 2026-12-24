import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseRule } from "./ILooseRule";

/**
 * List what of a touch gets its force.
 *
 * @param grips How the place moves with both sides, those of the second one with a negative share.
 * @param still The side that goes on as if nothing had met it, or `null` when both answer.
 */
export function listAnswering(
  grips: readonly ILooseGrip[],
  still: ILooseRule["still"],
): readonly ILooseGrip[] {
  if (still === null) return grips;
  return grips.filter(
    ({ share }) => share !== 0 && share > 0 === (still === 1),
  );
}
