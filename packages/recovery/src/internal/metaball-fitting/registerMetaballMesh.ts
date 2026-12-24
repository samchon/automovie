import type { IAutoMovieRecoveryMetaball as Artifact } from "@automovie/interface";

import { MILLIMETRES_PER_METRE } from "../units/MILLIMETRES_PER_METRE";
import { metaballTriples } from "./metaballTriples";

/** Assign fresh triangle ordinals after each edit or resolution change. */
export function registerMetaballMesh(
  part: Artifact.ISurface,
): Artifact.IComponent {
  if (!part.mesh?.indices?.length)
    throw new RangeError("No indexed surface for " + part.id);
  return {
    id: part.id,
    verticesMm: metaballTriples(part.mesh.positions, MILLIMETRES_PER_METRE),
    triangles: metaballTriples(part.mesh.indices, 1),
  };
}
