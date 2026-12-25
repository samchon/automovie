import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMover } from "./ILooseMover";
import { leavesOf } from "./leavesOf";

/**
 * Find the link of its own body in whose axes the places of a part are stored.
 *
 * It is the one on which all held points sit. The numbers stay small there and change
 * slowly, so few of them are needed.
 *
 * A link that is itself moved here does not count: its movement is stored with an error of
 * its own, and the points would get that one on top.
 *
 * @returns Its number among what leads, or -1 for the world.
 */
export function findStoreMover(
  { movers, ties, holds }: ILooseCase,
  { part, first, count }: ILooseMatter,
): number {
  function owns(point: number): boolean {
    return point >= first && point < first + count;
  }
  const own: readonly number[] = ties.filter(({ point }) => owns(point)).map(
    ({ mover }) => mover,
  );
  if (own.length === 0) return -1;
  const [mover] = own;
  const { body, link }: ILooseMover = movers[mover];
  if (body !== part.body || link < 0 || own.some((other) => other !== mover))
    return -1;
  function strays(end: ILooseEnd, other: ILooseEnd): boolean {
    return leavesOf(end).some(({ points }) => points.some(owns)) &&
      leavesOf(other).some((
      own,
    ) => own.mover !== mover);
  }
  return holds.some(({ a, b, over }) => (over
    ? [a, ...over, b].some((end) =>
        leavesOf(end).some(({ points }) => points.some(owns)),
      )
    : strays(a, b) || strays(b, a)))
    ? -1
    : mover;
}
