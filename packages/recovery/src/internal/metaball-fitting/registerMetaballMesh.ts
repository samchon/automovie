import type { IAutoMovieRecoveryMetaball } from "../contracts";

import { metaballTriples } from "./metaballTriples";

/** Assign fresh triangle ordinals after each edit or resolution change, in the given unit. */
export function registerMetaballMesh(
  part: IAutoMovieRecoveryMetaball.ISurface,
  metresPerUnit: number,
): IAutoMovieRecoveryMetaball.IComponent {
  if (!part.mesh?.indices?.length)
    throw new RangeError("No indexed surface for " + part.id);
  return {
    id: part.id,
    vertices: metaballTriples(part.mesh.positions, 1 / metresPerUnit),
    triangles: metaballTriples(part.mesh.indices, 1),
  };
}
