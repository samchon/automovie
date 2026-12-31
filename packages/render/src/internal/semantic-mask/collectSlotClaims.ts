import type { IAutoMovieRenderContent } from "@automovie/interface";

import type { IClaim } from "./IClaim";
import { populationNodeName } from "./populationNodeName";

/**
 * One claim for each member of each population. A hero is a node of the scene,
 * whose colour it has. The slot of a timed hero has a claim too, for the seconds
 * in which it stands in the crowd.
 */
export function collectSlotClaims(subject: IAutoMovieRenderContent): IClaim[] {
  return (subject.populations ?? []).flatMap((
    { id, count, heroes },
  ): IClaim[] => {
    const nodes: ReadonlySet<number> = new Set(
      heroes
        .filter(({ from, to }): boolean => from === undefined && to === undefined)
        .map(({ slot }): number => slot),
    );
    const owner: string = populationNodeName(id);
    const claims: IClaim[] = [];
    for (let index: number = 0; index < count; ++index)
      if (!nodes.has(index))
        claims.push({
          id: `population-slot:${id}#${index}`,
          kind: "population-slot",
          label: null,
          owner,
          nodes: [],
          slot: { population: id, index },
        });
    return claims;
  });
}
