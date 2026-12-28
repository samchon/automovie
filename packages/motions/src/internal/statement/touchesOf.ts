import type {
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
} from "@automovie/interface";

import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { IOwnNames } from "./IOwnNames";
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
  own: IOwnNames,
): readonly StatementDraft[] {
  // One that lies in the next pass ends with the cycle.
  const share = (
    value: number | IAutoMovieNumberSum | IAutoMovieInstantReference,
    of?: number | IAutoMovieNumberSum,
  ): IAutoMovieInstantReference => typeof value === "number" || value.type === "sum"
    ? shareOf("pass", value, true, of, own) : value;
  return touches.flatMap((
    { from, to, of, sets, comes, a, b, ...join }: AutoMovieMotionReach.IRepeat.ITouch,
    index: number,
  ): readonly StatementDraft[] => {
    const leaves: string = `${tag}Sets${index}`;
    const before: number | null = comes === undefined ? sets : null;
    // Where no pass was before, this moment is the begin of the act.
    const out: IAutoMovieInstantReference | null = before !== null ? { ...own.at(leaves), later: -1 } : comes === undefined ? null : share(comes, of);
    return [
      ...(before === null ? [] : [after(leaves, share(before), 0)]),
      joined(`${tag}${index}`, during(share(from, of), share(to, of)), a, facing(b), out === null ? join : { ...join, begin: approached(join.begin, out) }),
    ];
  });
}
