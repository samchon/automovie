import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { IOwnNames } from "./IOwnNames";
import type { StatementDraft } from "./StatementDraft";
import { after } from "./after";
import { approached } from "./approached";
import { clockNumber } from "./clockNumber";
import { during } from "./during";
import { facing } from "./facing";
import { isMoment } from "./isMoment";
import { joined } from "./joined";
import { shareOf } from "./shareOf";
import { sharedMoment } from "./sharedMoment";
import { sharedNumber } from "./sharedNumber";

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
  label: string,
): readonly StatementDraft[] {
  return touches.flatMap((
    { from, to, of, sets, comes, a, b, ...join }: AutoMovieMotionReach.IRepeat.ITouch,
    index: number,
  ): readonly StatementDraft[] => {
    const id: string = `@${label}/${tag}${index}`;
    const total: IAutoMovieStagingNumber | undefined = of === undefined
      ? undefined : sharedNumber(`${id}.of`, of, true);
    const share = (
      field: "from" | "to" | "comes",
      value: IAutoMovieStagingNumber | IAutoMovieInstantReference,
    ): IAutoMovieInstantReference => isMoment(value)
      ? sharedMoment(`${id}.${field}`, value, true, "clock")
      : shareOf(
          "pass",
          clockNumber(`${id}.${field}`, value, true),
          field === "to" ? true : undefined,
          total,
          own,
        );
    const leaves: string = `${tag}Sets${index}`;
    const before: IAutoMovieStagingNumber | null = comes === undefined ? sets : null;
    // Where no pass was before, this moment is the begin of the act.
    const out: IAutoMovieInstantReference | null = before !== null ? { ...own.at(leaves), later: -1 } : comes === undefined ? null : share("comes", comes);
    return [
      ...(before === null ? [] : [after(
        leaves,
        shareOf("pass", sharedNumber(`${id}.sets`, before, true), undefined, undefined, own),
        0,
      )]),
      joined(`${tag}${index}`, during(share("from", from), share("to", to)), a, facing(b), out === null ? join : { ...join, begin: approached(join.begin, out) }),
    ];
  });
}
