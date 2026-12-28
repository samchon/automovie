import type {
  IAutoMovieRigSolid,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IPassingSolid } from "./IPassingSolid";

/** List the solids of all links of a motion that count. */
export function listPassingSolids(
  { bodies }: Pick<IAutoMovieStagedMotion, "bodies">,
  counts: (body: number, link: number) => boolean,
): readonly IPassingSolid[] {
  const result: IPassingSolid[] = [];
  for (let body: number = 0; body < bodies.length; ++body) {
    const rig = bodies[body]!.rig;
    const solidsByLink: Map<string, readonly IAutoMovieRigSolid[]> = new Map();
    for (const entry of rig.rig.links)
      if (!solidsByLink.has(entry.id)) solidsByLink.set(entry.id, entry.solids);
    for (let link: number = 0; link < rig.links.length; ++link) {
      if (!counts(body, link)) continue;
      const solids: readonly IAutoMovieRigSolid[] | undefined =
        solidsByLink.get(rig.links[link]!.id);
      if (solids === undefined) continue;
      for (const solid of solids) result.push({ body, link, solid });
    }
  }
  return result;
}
