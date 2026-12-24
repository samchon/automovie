import type { ILooseCase } from "./ILooseCase";
import type { ILooseLap } from "./ILooseLap";

/**
 * Write the places at which a cord touches a cord, each with the cord whose point or piece stands first in
 * it: nine numbers each, and behind them how many numbers these are.
 */
export function packLaps(
  { owners, masses, pieces }: Pick<ILooseCase, "owners" | "masses" | "pieces">,
  laps: readonly ILooseLap[],
  cord: number,
): readonly number[] {
  const own: readonly number[] = laps.filter(({ a }) => owners[a < masses.length ? a : pieces[2 * (a - masses.length)]] === cord)
    .flatMap(({ a, b, mark, anchor, feet, sunk }) => [a, b, mark, ...anchor, ...feet, sunk]);
  return [...own, own.length];
}
