import type { IAutoMovieModel, IAutoMovieModelOutput } from "@automovie/interface";
import type * as THREE from "three";

import { bindCollisionAssembly } from "../collision-inspection/bindCollisionAssembly";
import { setDrawFault } from "../draw-faults/setDrawFault";

/**
 * Bind the parts of a model without a rig as one rigid assembly, and tell the
 * overlaps that its fits do not state.
 *
 * One warning on the model counts them and names the first, since the parts of one
 * row overlap alike. A model in which nothing overlaps carries none. A part that
 * nobody sees, being of a clear material or the place of a stream, overlaps nothing.
 */
export function bindModelAssembly(
  model: Pick<IAutoMovieModel, "id" | "parts" | "materials" | "fits" | "outputs">,
  group: THREE.Object3D,
  parts: ReadonlyMap<string, THREE.Object3D>,
): void {
  const ids: ReadonlyMap<string, string> = new Map(
    Array.from(parts, ([id, { uuid }]): readonly [string, string] => [uuid, id]),
  );
  const outputs: readonly IAutoMovieModelOutput[] = model.outputs ?? [];
  const clear: ReadonlySet<string> = new Set(model.materials
    .filter(({ id, opacity }) => opacity === 0 &&
      !outputs.some(({ to }) => to.type === "material" && to.material === id && to.property === "opacity"))
    .map(({ id }) => id));
  const unseen: ReadonlySet<string> = new Set([
    ...model.parts.filter(({ material }) => material !== null && clear.has(material)).map(({ id }) => id),
    ...outputs.flatMap(({ to }) => (to.type === "stream" ? [to.part] : [])),
  ]);
  function stated(first: string, second: string): number {
    if (unseen.has(ids.get(first)!) || unseen.has(ids.get(second)!)) return Infinity;
    let depth: number = 0;
    for (const fit of model.fits ?? [])
      if (fit.depth > depth && fit.parts.includes(ids.get(first)!) && fit.parts.includes(ids.get(second)!))
        depth = fit.depth;
    return depth;
  }
  const [first, ...others] = bindCollisionAssembly(group, parts.values(), 0, stated);
  if (first !== undefined) setDrawFault(group, {
    code: "parts-overlap",
    category: "warning",
    message: `The parts "${ids.get(first.first)}" and "${ids.get(first.second)}" of the model "${model.id}" lie ${first.depth.toPrecision(3)} m or more in each other, which no fit of the model states${
      others.length === 0 ? "" : `. ${others.length + 1} pairs of its parts do so`
    }. They are drawn as they stand.`,
  });
}
