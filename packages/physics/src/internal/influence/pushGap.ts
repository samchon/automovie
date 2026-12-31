import { SPARE } from "../free-flight/SPARE";
import type { IInfluenceGap } from "./IInfluenceGap";
import type { ILeverGap } from "./ILeverGap";
import type { ISplitGap } from "./ISplitGap";
import { addGap } from "./addGap";
import { sizeTimes } from "./sizeTimes";

/**
 * Add the change of a push at a place, with that of its moment about the origin of the root.
 *
 * A push that goes against the change of the speed of its place takes as much power about the root. So what is a loss at the
 * place is one for the whole body.
 *
 * @param size Greatest size of the push in either state, newtons.
 */
export function pushGap(
  { force, moment }: IInfluenceGap,
  { arm, shift }: ILeverGap,
  size: number,
  change: ISplitGap,
): IInfluenceGap {
  return {
    force: addGap(force, change),
    moment: addGap(moment, {
      placed: (sizeTimes(shift, size) + sizeTimes(arm, change.placed)) * (1 + SPARE),
      sped: sizeTimes(arm, change.sped) * (1 + SPARE),
      driven: sizeTimes(arm, change.driven) * (1 + SPARE),
    }),
  };
}
