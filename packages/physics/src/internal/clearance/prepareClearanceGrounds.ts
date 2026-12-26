import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceGrounds } from "./IClearanceGrounds";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { prepareClearancePart } from "./prepareClearancePart";

/**
 * Hold the parts of solids that are proven more than once, and the buffers for each set of links.
 *
 * What a proof reads of a link follows from its solids and the slack alone. So links of several sets
 * that have the same list of solids share it, whatever carries them and whatever their numbers are.
 */
export function prepareClearanceGrounds(): (bodies: AutoMoviePhysicsClearancePreparing.IPrepared) => IClearanceGrounds {
  /** By the solids of a link, for each slack. */
  const shapes: Map<number, Map<readonly IAutoMovieRigSolid[], IClearancePart>> = new Map();
  return (bodies) => {
    /** By link, for each slack. */
    const parts: Map<number, Map<number, IClearancePart>> = new Map();
    let work: IClearanceWorkspace | null = null;
    return {
      bodies,
      partOf: (link, slack) => {
        const own: Map<number, IClearancePart> = ownOf(parts, slack);
        let part: IClearancePart | undefined = own.get(link);
        if (part === undefined) {
          const known: Map<readonly IAutoMovieRigSolid[], IClearancePart> = ownOf(shapes, slack);
          const { solids } = bodies.links[link]!;
          let shape: IClearancePart | undefined = known.get(solids);
          if (shape === undefined) {
            shape = prepareClearancePart(bodies, link, slack);
            known.set(solids, shape);
          }
          part = shape.link === link ? shape : { ...shape, link };
          own.set(link, part);
          work = null;
        }
        return part;
      },
      workspace: () => {
        work ??= createClearanceWorkspace(
          [...parts.values()].flatMap((own) => [...own.values()].flatMap(({ solids }) => solids)),
        );
        return work;
      },
    };
  };
}

/** What is known for one slack. */
function ownOf<Key>(known: Map<number, Map<Key, IClearancePart>>, slack: number): Map<Key, IClearancePart> {
  let own: Map<Key, IClearancePart> | undefined = known.get(slack);
  if (own === undefined) {
    own = new Map();
    known.set(slack, own);
  }
  return own;
}
