import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILooseHold } from "./ILooseHold";
import { leavesOf } from "./leavesOf";
import { readEnd } from "./readEnd";

/**
 * Read both ends of a hold.
 *
 * A cord whose twist its points do not tell cannot be turned about its own line. When no rigid body takes part,
 * nothing could answer that turn, so it is free.
 */
export function readHold(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  { a, b }: Pick<ILooseHold, "a" | "b">,
  places: Float64Array,
  states: Float64Array,
  second: number,
): IHoldReading {
  const [near, far]: readonly ILooseEndReading[] = [a, b].map((end) =>
    readEnd(one, end, places, states, second),
  );
  const leaves: readonly ILooseEnd[] = [a, b].flatMap((end) => leavesOf(end, true));
  const bare: boolean = leaves.every(({ rigid }) => rigid < 0);
  /** Whether a rule turns an end by where something lies, or a mean of such ends. */
  function isAimed({ made }: ILooseEnd): boolean {
    return made !== undefined && (made.rule.axes === "first" ||
      ((made.rule.axes === "all" || made.rule.axes === "always") && made.members.some(({ end }) => isAimed(end))) ||
      (made.rule.axes === "second" && made.members[1] !== undefined && isAimed(made.members[1].end)));
  }
  const line: ILooseEndReading["line"] = bare ? (near.line ?? far.line) : null;
  return {
    near,
    far,
    bare,
    soft: bare || isAimed(a) || isAimed(b),
    lever: Math.min(
      near.reach,
      far.reach,
      ...leaves.flatMap(({ rigid }) => (rigid < 0 ? [] : [one.rigids[rigid].reach])),
    ),
    across: (turn) => {
      if (!line) return turn;
      const along: number = turn[0] * line[0] + turn[1] * line[1] + turn[2] * line[2];
      return turn.map((value, axis) => value - along * line[axis]);
    },
  };
}

/** Both ends of a hold at a second. */
interface IHoldReading {
  readonly near: ILooseEndReading;
  readonly far: ILooseEndReading;

  /** Metres at whose end a turn between both gives way as a touch does. */
  readonly lever: number;

  /** Whether neither end is a rigid body, so that only points could turn. */
  readonly bare: boolean;

  /** Whether what carries the ends may not be able to follow all of a turn, because points or a rule turn them. */
  readonly soft: boolean;

  /** Take out of a turn what no point there can follow: that about the line of a cord. */
  readonly across: (turn: readonly number[]) => readonly number[];
}
