import type { IAssemblyOverlap } from "../collision-inspection/IAssemblyOverlap";
import type { IDrawFault } from "../draw-faults/IDrawFault";

/**
 * Tell the overlaps of the parts of a model that no fit states, as one warning.
 *
 * It names the first pair and counts them, since the parts of one row overlap alike.
 *
 * @param overlaps The pairs by the ids of their parts.
 * @param end What the model does while they overlap, such as the joint that stands at
 *   an end of its range. Absent, they overlap as built.
 */
export function tellPartOverlaps(
  model: string,
  overlaps: readonly IAssemblyOverlap[],
  end?: string,
): readonly IDrawFault[] {
  const [first] = overlaps;
  if (first === undefined) return [];
  return [{
    code: end === undefined ? "parts-overlap" : "parts-overlap-at-end",
    ...(end !== undefined && { about: end }),
    category: "warning",
    message: `The parts "${first.first}" and "${first.second}" of the model "${model}" lie ${first.depth.toPrecision(3)} m or more in each other${
      end === undefined ? "" : ` with ${end}`
    }, which no fit of the model states${
      overlaps.length === 1 ? "" : `. ${overlaps.length} pairs of its parts do so`
    }. They are drawn as they stand.`,
  }];
}
