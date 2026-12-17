import type { IAutoMovieRecoveryMetaball as Artifact } from "@automovie/interface";

import { metaballTriples } from "./metaballTriples";

/** Assign fresh triangle ordinals after each edit or resolution change. */
export function registerMetaballMesh(
  part: Artifact.ISurface,
): Artifact.IComponent {
  if (!part.mesh?.indices?.length)
    throw new RangeError("No indexed surface for " + part.id);
  return {
    id: part.id,
    verticesMm: metaballTriples(part.mesh.positions, 1000),
    triangles: metaballTriples(part.mesh.indices, 1),
  };
}
