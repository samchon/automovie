import type { ILooseHold } from "./ILooseHold";

/**
 * Read which share of the gap at its begin a hold that is drawn shut still leaves at a second: 1 at its begin and 0
 * from the time on in which it closes. It starts and ends without a speed.
 *
 * @returns 0 for a hold whose ends meet from the begin on.
 */
export function readOpen(
  { during, closes }: Pick<ILooseHold, "during" | "closes">,
  second: number,
): number {
  if (!closes) return 0;
  const share: number = Math.min(
    1,
    Math.max(0, (second - during.start) / closes),
  );
  return (1 - share) * (1 - share) * (1 + 2 * share);
}
