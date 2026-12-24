import type { ILooseChains } from "./ILooseChains";
import type { ILooseLap } from "./ILooseLap";

/** What the step before keeps of places at which cords touch. */
export interface IRecalled {
  /** What was kept of a point or a piece on a piece. */
  readonly last: (a: number, b: number) => ILooseLap | null;

  /** Whether two pieces were let go. */
  readonly gone: (a: number, b: number) => boolean;
}

/**
 * Look up what is kept of places at which cords touch.
 *
 * A touch slides from one piece to the next. So where nothing is kept of two of them, what is kept of
 * their neighbours counts.
 *
 * @param points Count of all points, behind which pieces are numbered.
 */
export function recallLap(laps: readonly ILooseLap[], { befores, behinds, around }: ILooseChains, points: number): IRecalled {
  const count: number = befores.length;
  const kept: Map<number, ILooseLap> = new Map(laps.map((lap) => [lap.a * count + lap.b, lap]));
  function beside(piece: number): readonly number[] {
    return [piece, befores[piece], behinds[piece]].filter((other) => other >= 0);
  }
  /** What is kept of two pieces, whichever of them stands first. */
  function between(a: number, b: number): ILooseLap | undefined {
    return kept.get((points + a) * count + b) ?? kept.get((points + b) * count + a);
  }
  function last(a: number, b: number): ILooseLap | null {
    const own: ILooseLap | undefined = kept.get(a * count + b);
    if (own && own.mark !== 2) return own;
    for (const other of beside(b))
      for (const item of a < points ? [a] : beside(a - points).map((piece) => points + piece)) {
        const found: ILooseLap | undefined = kept.get(item * count + other);
        if (found && found.mark !== 2) return found;
      }
    return null;
  }
  function gone(a: number, b: number): boolean {
    const own: readonly number[] = a < points ? around[a] : [a - points];
    return own.some((piece) => beside(piece).some((one) => beside(b).some((other) => between(one, other)?.mark === 2)));
  }
  return laps.length === 0 ? { last: () => null, gone: () => false } : { last, gone };
}
