import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseLapPair } from "./ILooseLapPair";
import type { ILoosePair } from "./ILoosePair";

/**
 * List what may push each other in a step when both sides move. A led side shares nothing. Cords
 * that meet share the points of both sides.
 */
export function listCouplings(
  { solids, masses, pieces }: ILooseCase,
  pairs: readonly ILoosePair[],
  meets: readonly Pick<ILooseGap, "meet">[],
  laps: readonly ILooseLapPair[] = [],
): readonly ILooseCoupling[] {
  return [
    ...pairs.flatMap(({ points, solid }): ILooseCoupling[] => {
      const { rigid } = solids[solid];
      return rigid < 0 ? [] : [{ points, rigids: [rigid] }];
    }),
    ...meets.flatMap(({ meet: { a, b } }): ILooseCoupling[] => (solids[b].rigid < 0 ? [] : [{ points: [], rigids: [solids[a].rigid, solids[b].rigid] }])),
    ...laps.map(({ a, b }): ILooseCoupling => {
      const own: readonly number[] = a < masses.length ? [a] : [pieces[2 * (a - masses.length)], pieces[2 * (a - masses.length) + 1]];
      return { points: [...own, pieces[2 * b], pieces[2 * b + 1]], rigids: [] };
    }),
  ];
}
