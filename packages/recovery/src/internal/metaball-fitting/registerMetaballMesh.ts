import type { IAutoMovieRecoveryMetaball as Artifact } from "@automovie/interface";

import { metaballTriples } from "./metaballTriples";

/** Assign fresh triangle ordinals after each edit or resolution change, in the given unit. */
export function registerMetaballMesh(
  part: Artifact.ISurface,
  metresPerUnit: number,
): Artifact.IComponent {
  if (!part.mesh?.indices?.length)
    throw new RangeError("No indexed surface for " + part.id);
  return {
    id: part.id,
    vertices: metaballTriples(part.mesh.positions, 1 / metresPerUnit),
    triangles: metaballTriples(part.mesh.indices, 1),
  };
}
