import type { grip } from "../handling/grip";
import { FINGERS } from "../whole-body/FINGERS";

/** The one way of the digits from the open hand to a shape, and the first contact along it. */
export namespace closurePath {
  /** Shares of the way at which the exhaustive scan looks. */
  export const SHARES: readonly number[] = Array.from({ length: 65 }, (_, i) => i / 64);

  /** Halvings of the root below one step of the scan. */
  const ROUNDS = 12;

  /** The digits so far along the way from the open hand to a shape. */
  export function at(share: number, shape: grip.Shape): grip.IFingers {
    const flat = FINGERS.flat;
    return Object.fromEntries(Object.entries(FINGERS[shape] as grip.IFingers).map(([digit, end]) => {
      const open: readonly number[] = flat[digit as keyof grip.IFingers];
      return [digit, (end as readonly number[]).map((value, index) => (open[index] ?? 0) + share * (value - (open[index] ?? 0)))];
    })) as unknown as grip.IFingers;
  }

  /**
   * The first contact along the way. A scan looks at every share. One root is taken only where the
   * gap certifies it, that is where it never grows from the open hand to the first share that touches.
   */
  export function firstContact(gap: (share: number) => number) {
    const gaps: readonly number[] = SHARES.map(gap);
    const scanned: number = gaps.findIndex((one) => one <= 0);
    const certified: boolean = scanned > 0 && gaps.slice(1, scanned + 1).every((one, i) => one <= gaps[i]!);
    let root: number | null = null;
    if (certified) {
      let [low, high] = [0, SHARES[scanned]!];
      for (let round = 0; round < ROUNDS; ++round) {
        const middle = (low + high) / 2;
        if (gap(middle) <= 0) high = middle;
        else low = middle;
      }
      root = high;
    }
    return { scanned: scanned < 0 ? null : SHARES[scanned]!, root, end: gaps.at(-1)! };
  }
}
