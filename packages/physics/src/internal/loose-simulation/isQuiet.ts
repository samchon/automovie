import type { ILooseCase } from "./ILooseCase";
import { SAME } from "./SAME";
import { leavesOf } from "./leavesOf";
import { readOpen } from "./readOpen";
import { standsWithin } from "./standsWithin";

/** Whether nothing that leads or acts changes between two seconds. */
export function isQuiet(
  { props: { changes, supports }, movers, laws, pushes, rigids, shifts, poses, holds, drives }: ILooseCase,
  start: number,
  end: number,
): boolean {
  if (
    supports?.some(({ during }) => during.start < end && during.end > start) ||
    changes.some((change) => change.type === "edge" && change.during.start < end && change.during.end > start)
  )
    return false;
  // Of an outside force nobody tells whether it stays, nor of a body whether it goes on changing.
  if (
    laws.some(({ vary, wave }) => vary !== null || wave !== null) ||
    rigids.some((
    { outside, shape },
  ) => outside !== null || !shape.stands(start, end))
  )
    return false;
  if (
    holds.some((hold) => hold.during.start < end && hold.during.end > start && readOpen(hold, start) > 0)
  )
    return false;
  if (
    holds.some(({ rows, yields }) => (yields && !standsWithin(yields.size, start, end)) || rows.some((
      { least, most },
    ) => !standsWithin(least, start, end) || !standsWithin(most, start, end)))
  )
    return false;
  if (
    holds.some(({ a, b, over }) => [a, ...(over ?? []), b].flatMap((end) => leavesOf(end)).some((
      { along },
    ) => along && !standsWithin(along.at, start, end)))
  )
    return false;
  if (
    pushes.some(({ law }) => (law.type === "impulse"
      ? law.during.start > start - SAME && law.during.start < end - SAME
      : law.during.start < end && law.during.end > start && !standsWithin(law.size, start, end)))
  )
    return false;
  if (drives.some(({ wanted }) => !standsWithin(wanted, start, end)))
    return false;
  return [...movers, ...shifts].every(({ move }) => standsWithin(move, start, end))
    && poses.every(({ led }) => led.every(({ curve }) => standsWithin(curve, start, end)))
    && laws.every(({ law }) =>
      standsWithin(law.size, start, end) &&
      (law.type !== "fluid" || standsWithin(law.level ?? null, start, end)),
    );
}
