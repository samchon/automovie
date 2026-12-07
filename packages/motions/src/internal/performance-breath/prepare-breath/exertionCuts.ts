import type { IBout } from "./IBout";
import { ONSET } from "./ONSET";

/** The analytic envelope is linear between these knots and pairwise crossings. */
export function exertionCuts(
  bouts: readonly IBout[],
  lo: number,
  hi: number,
): number[] {
  const knots: number[] = lo === -Infinity && hi === Infinity ? [0] : [lo, hi];
  for (const bout of bouts) {
    const own: number[] = [
      bout.start,
      bout.start + ONSET,
      bout.end,
      bout.end + bout.recovery,
      (1 + bout.start / ONSET + bout.end / bout.recovery) /
        (1 / ONSET + 1 / bout.recovery),
    ];
    for (const t of own) if (t > lo && t < hi) knots.push(t);
  }
  knots.sort((a: number, b: number): number => a - b);
  const cuts: number[] = [knots[0]!];
  for (let k: number = 1; k < knots.length; k++) {
    const a: number = knots[k - 1]!;
    const b: number = knots[k]!;
    if (b <= a) continue;

    // Where two bouts' lines cross inside this span, the envelope changes line.
    const crossings: number[] = [b];
    for (let i: number = 0; i < bouts.length; i++)
      for (let j: number = i + 1; j < bouts.length; j++) {
        const da: number = bouts[i]!.drive(a) - bouts[j]!.drive(a);
        const db: number = bouts[i]!.drive(b) - bouts[j]!.drive(b);
        if (da * db < 0) crossings.push(a + ((b - a) * da) / (da - db));
      }
    crossings.sort((x: number, y: number): number => x - y);
    cuts.push(...crossings);
  }
  return cuts;
}
