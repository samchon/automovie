import type { IClearanceReader } from "../clearance/IClearanceReader";
import type { IClearanceSolid } from "../clearance/IClearanceSolid";
import { createClearanceWorkspace } from "../clearance/createClearanceWorkspace";
import { gatherClearanceSolids } from "../clearance/gatherClearanceSolids";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";

/** Retain local geometry across poses. The triangle query owns its own scratch. */
export function prepareFacetQueries(
  { links, solids }: Pick<ILooseCase, "links" | "solids">,
  reader?: IClearanceReader | null,
): Pick<ILooseMeshSpan, "solids" | "work"> {
  const active: IClearanceSolid[] = [];
  const walled = solids.map((_, solid) => {
    if (!links || links.faults[solid] !== null || !links.links[solid]?.solids.length)
      return null;
    const [own] = reader?.solidsByLink?.[solid] ?? gatherClearanceSolids(links, solid);
    // On a plane a corner is at least as near as any point of the facet.
    if (!own || own.type === "ground") return null;
    active.push(own);
    return own;
  });
  let work: ILooseMeshSpan["work"] | undefined;
  return {
    solids: walled,
    get work() {
      work ??= createClearanceWorkspace(active);
      return work;
    },
  };
}
