import type { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";

/** Say on a skin what its drawn shape does not meet of its strain and contacts. */
export function nameSkinMiss(
  mesh: THREE.Object3D,
  missed: AutoMovieGeometryImplicitSkinning.IDisplacement["missed"],
): void {
  if (missed === undefined) {
    clearDrawFaults(mesh, "skin-unmet");
    return;
  }
  const { load, stretched, leaned, flat }: typeof missed = missed;
  const parts: string[] = [];
  if (load > 0)
    parts.push(`${(100 * load).toFixed(1)} percent of the load of its shape is left over`);
  if (stretched) parts.push("a triangle is longer than its strain allows");
  if (leaned) parts.push("a triangle leans further than it may");
  if (flat > 0) parts.push(`the joints press ${flat} of its vertices flat`);
  setDrawFault(mesh, {
    code: "skin-unmet",
    message: `The skin "${mesh.name}" is drawn as near as it could be solved: ${parts.join(", ")}.`,
  });
}
