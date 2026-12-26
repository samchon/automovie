import type { IAutoMovieInstantReference, IAutoMovieNumberSum } from "@automovie/interface";

import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { StatementDraft } from "./StatementDraft";
import { after } from "./after";
import { approached } from "./approached";
import { during } from "./during";
import { facing } from "./facing";
import { joined } from "./joined";
import { shareOf } from "./shareOf";

/**
 * The contacts of one pass of the cycle `pass`, each with the moment at which its end sets
 * out in the pass before.
 *
 * @param tag Begin of their ids.
 */
export function touchesOf(
  tag: string,
  touches: readonly AutoMovieMotionReach.IRepeat.ITouch[],
): readonly StatementDraft[] {
  // Every share lies in the present pass, so no moment behind it is asked for.
  const share = (value: number | IAutoMovieNumberSum, of?: number | IAutoMovieNumberSum): IAutoMovieInstantReference => shareOf(
    "pass",
    value,
    "pass",
    of,
  );
  return touches.flatMap((
    { from, to, of, sets, a, b, ...join }: AutoMovieMotionReach.IRepeat.ITouch,
    index: number,
  ): readonly StatementDraft[] => {
    const leaves: string = `${tag}Sets${index}`;
    return [
      ...(sets === null ? [] : [after(leaves, share(sets), 0)]),
      joined(`${tag}${index}`, during(share(from, of), share(to, of)), a, facing(b),
        // Where no pass was before, this moment is the begin of the act.
        sets === null ? join : { ...join, begin: approached(join.begin, { type: "instant", id: leaves, later: -1 }) }),
    ];
  });
}
