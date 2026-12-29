import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceGrounds } from "./IClearanceGrounds";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { prepareClearancePart } from "./prepareClearancePart";
import { turnsInItself } from "./turnsInItself";

/**
 * Hold the parts of solids that are proven more than once, and the buffers for each set of links.
 *
 * What a proof reads of a link follows from its solids and the slack alone. So links of several sets
 * that have the same list of solids share it, whatever carries them and whatever their numbers are.
 * Only whether the turn of a link leaves its solids where they are hangs on the link too.
 */
export function prepareClearanceGrounds(): (
  bodies: AutoMoviePhysicsClearancePreparing.IPrepared,
) => IClearanceGrounds {
  /** By the solids of a link, for each slack. */
  const shapes: Map<number, Map<readonly IAutoMovieRigSolid[], IShape>> = new Map();
  return (bodies) => {
    /** By link, for each slack. */
    const parts: Map<number, Map<number, IClearancePart>> = new Map();
    const parents: Int32Array = Int32Array.from(
      bodies.links,
      ({ parent }) => parent,
    );
    let still: Float64Array | null = null;
    const scratch: Float64Array = new Float64Array(3);
    let work: IClearanceWorkspace | null = null;
    return {
      bodies,
      parents,
      partOf: (link, slack) => {
        const own: Map<number, IClearancePart> = ownOf(parts, slack);
        let part: IClearancePart | undefined = own.get(link);
        if (part === undefined) {
          const known: Map<readonly IAutoMovieRigSolid[], IShape> = ownOf(shapes, slack);
          const { solids } = bodies.links[link]!;
          let shape: IShape | undefined = known.get(solids);
          if (shape === undefined) {
            shape = prepareClearancePart(bodies, link, slack);
            known.set(solids, shape);
          }
          if (still === null) {
            still = new Float64Array(7 * bodies.links.length);
            for (let k: number = 0; k < bodies.links.length; ++k)
              still[7 * k + 6] = 1;
          }
          const shaped: IClearancePart = { ...shape, link, spins: false };
          part = {
            ...shape,
            link,
            // The part is fixed to its link, so any pose of the link tells. Here all of them stand in the world itself.
            spins: turnsInItself(bodies.links, link, shaped, still, scratch),
          };
          own.set(link, part);
          work = null;
        }
        return part;
      },
      workspace: () => {
        work ??= createClearanceWorkspace(
          [...parts.values()].flatMap((own) => [...own.values()].flatMap((
            { solids },
          ) => solids)),
        );
        return work;
      },
    };
  };
}

/** What the solids of a link give, whatever carries it. */
type IShape = ReturnType<typeof prepareClearancePart>;

/** What is known for one slack. */
function ownOf<Key, Value>(
  known: Map<number, Map<Key, Value>>,
  slack: number,
): Map<Key, Value> {
  let own: Map<Key, Value> | undefined = known.get(slack);
  if (own === undefined) {
    own = new Map();
    known.set(slack, own);
  }
  return own;
}
