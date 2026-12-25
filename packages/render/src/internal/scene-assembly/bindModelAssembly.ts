import type { IAutoMovieModel } from "@automovie/interface";
import type * as THREE from "three";

import { bindCollisionAssembly } from "../collision-inspection/bindCollisionAssembly";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { readModelFits } from "./readModelFits";
import { tellPartOverlaps } from "./tellPartOverlaps";

/**
 * Bind the parts of a model without a rig as one rigid assembly, and tell the
 * overlaps that its fits do not state, by {@link tellPartOverlaps}.
 */
export function bindModelAssembly(
  model: Pick<IAutoMovieModel, "id" | "parts" | "materials" | "fits" | "outputs">,
  group: THREE.Object3D,
  parts: ReadonlyMap<string, THREE.Object3D>,
): void {
  const ids: ReadonlyMap<string, string> = new Map(
    Array.from(parts, ([id, { uuid }]): readonly [string, string] => [uuid, id]),
  );
  const depthOf: ReturnType<typeof readModelFits> = readModelFits(model);
  const overlaps = bindCollisionAssembly(
    group, parts.values(), 0, (first, second) => depthOf(ids.get(first)!, ids.get(second)!),
  ).map(({ first, second, depth }) => ({ first: ids.get(first)!, second: ids.get(second)!, depth }));
  for (const fault of tellPartOverlaps(model.id, overlaps)) setDrawFault(group, fault);
}
