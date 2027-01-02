import type { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";

/** Say on a skin what its drawn shape does not meet of its strain and contacts. */
export function nameSkinMiss(
  mesh: THREE.Object3D,
  first: AutoMovieGeometryImplicitSkinning.IDisplacement["missed"],
  following?: AutoMovieGeometryImplicitSkinning.IDisplacement["missed"],
): void {
  // One finding per mesh and code. Keep each contributing key's own residual in order.
  const left: string = first ? describeMiss(mesh, first) : "";
  const right: string = following ? describeMiss(mesh, following) : "";
  const message: string = left && right ? left + " " + right : left || right;
  if (message) setDrawFault(mesh, { code: "skin-unmet", message });
  else clearDrawFaults(mesh, "skin-unmet");
}

function describeMiss(
  mesh: THREE.Object3D,
  missed: NonNullable<AutoMovieGeometryImplicitSkinning.IDisplacement["missed"]>,
): string {
  const { load, stretched, leaned, flat, short = 0, dulled = 0, faults = [] }: typeof missed = missed;
  const parts: string[] = [];
  if (load > 0)
    parts.push(`${(100 * load).toFixed(1)} percent of the load of its shape is left over`);
  if (stretched) parts.push("a triangle is longer than its strain allows");
  if (leaned) parts.push("a triangle leans further than it may");
  if (flat > 0) parts.push(`the joints press ${flat} of its vertices flat`);
  if (short > 0)
    parts.push(`a vertex stays up to ${Number((1000 * short).toPrecision(3))} mm short of its asked shift`);
  if (dulled > 0)
    parts.push(`a unit normal stays up to ${Number(dulled.toPrecision(3))} short of its asked change`);
  const sentences: readonly string[] = [
    ...(parts.length ? [`The skin "${mesh.name}" is drawn as near as it could be solved: ${parts.join(", ")}.`] : []),
    ...(faults.length ? [`The garment "${mesh.name}" does not fit as it should:`, ...faults] : []),
  ];
  return sentences.join(" ");
}
