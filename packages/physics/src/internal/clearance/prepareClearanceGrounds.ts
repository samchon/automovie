import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearanceGrounds } from "./IClearanceGrounds";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { prepareClearancePart } from "./prepareClearancePart";

/** Hold the parts and the buffers of solids that are proven more than once. */
export function prepareClearanceGrounds(
  bodies: AutoMoviePhysicsClearancePreparing.IPrepared,
): IClearanceGrounds {
  /** By link, for each slack. */
  const parts: Map<number, Map<number, IClearancePart>> = new Map();
  let work: IClearanceWorkspace | null = null;
  return {
    bodies,
    partOf: (link, slack) => {
      let own: Map<number, IClearancePart> | undefined = parts.get(slack);
      if (own === undefined) {
        own = new Map();
        parts.set(slack, own);
      }
      let part: IClearancePart | undefined = own.get(link);
      if (part === undefined) {
        part = prepareClearancePart(bodies, link, slack);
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
}
