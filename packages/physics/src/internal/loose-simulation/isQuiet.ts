import type { ILooseCase } from "./ILooseCase";
import { standsWithin } from "./standsWithin";

/** Whether nothing that leads or acts changes between two seconds. */
export function isQuiet(
  { props: { changes }, movers, laws, rigids, shifts, poses, holds, drives }: ILooseCase,
  start: number,
  end: number,
): boolean {
  if (
    changes.some((change) => change.type === "edge" && change.during.start < end && change.during.end > start)
  )
    return false;
  // Of an outside force nobody tells whether it stays, nor of a body whether it goes on changing.
  if (
    laws.some(({ vary }) => vary !== null) ||
    rigids.some((
    { outside, shape },
  ) => outside !== null || !shape.stands(start, end))
  )
    return false;
  if (
    holds.some(({ rows }) => rows.some(({ least, most }) => !standsWithin(least, start, end) || !standsWithin(most, start, end)))
  )
    return false;
  if (drives.some(({ wanted }) => !standsWithin(wanted, start, end)))
    return false;
  return [...movers, ...shifts].every(({ move }) => standsWithin(move, start, end))
    && poses.every(({ led }) => led.every(({ curve }) => standsWithin(curve, start, end))) && laws.every((
      { law },
    ) => standsWithin(law.size, start, end));
}
