import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILooseNear } from "./ILooseNear";
import type { ILoosePair } from "./ILoosePair";

/** List what may push each other in a step when both sides move. A led side shares nothing. */
export function listCouplings({ solids }: ILooseCase, pairs: readonly ILoosePair[], meets: readonly ILooseNear[]): readonly ILooseCoupling[] {
  return [
    ...pairs.flatMap(({ points, solid }): ILooseCoupling[] => {
      const { rigid } = solids[solid];
      return rigid < 0 ? [] : [{ points, rigids: [rigid] }];
    }),
    ...meets.flatMap(({ meet: { a, b } }): ILooseCoupling[] => (solids[b].rigid < 0 ? [] : [{ points: [], rigids: [solids[a].rigid, solids[b].rigid] }])),
  ];
}
