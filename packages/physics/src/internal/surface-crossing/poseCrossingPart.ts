import { AutoMovieGeometrySurfaceTreeOperations } from "@automovie/geometry";

import { upperProduct } from "../clearance/upperProduct";
import { boundGapRounding } from "../surface-gap/boundGapRounding";
import type { ICrossingForm } from "./ICrossingForm";
import type { ICrossingPart } from "./ICrossingPart";
import type { ICrossingSlot } from "./ICrossingSlot";

/** Give the surface of a part at its present place, carried there unless it stands there. */
export function poseCrossingPart(slot: ICrossingSlot): ICrossingPart {
  if (slot.part !== null && slot.posed) return slot.part;
  const { local, place }: ICrossingSlot = slot;
  const part: ICrossingPart =
    slot.part === null || slot.part.error !== slot.error ? raise(slot) : slot.part;
  slot.part = part;
  slot.posed = true;
  const { positions }: ICrossingPart = part;
  const used: Uint32Array | null = slot.shape.usedVertices;
  const count: number = used?.length ?? positions.length / 3;
  for (let i: number = 0; i < count; ++i) {
    const at: number = 3 * (used === null ? i : used[i]!);
    const x: number = local[at]!;
    const y: number = local[at + 1]!;
    const z: number = local[at + 2]!;
    for (let axis: number = 0; axis < 3; ++axis)
      positions[at + axis] =
        place[axis]! * x + place[3 + axis]! * y + place[6 + axis]! * z + place[9 + axis]!;
  }
  AutoMovieGeometrySurfaceTreeOperations.poseRayHierarchy(part.tree, positions, part.indices);
  // `placeOnCrossingEdge` rounds one share, two products and a sum of posed coordinates, which is
  // no more than posing them did. So twice the bound holds for a place on an edge as well.
  part.rounding = upperProduct(2, boundGapRounding(slot.extent, place));
  return part;
}

/** The surface over arrays of its own, whose places are still to be written. */
function raise(slot: ICrossingSlot): ICrossingPart {
  const form: ICrossingForm = slot.shape.form();
  const tree: ICrossingForm["tree"] = slot.part?.tree ?? {
    ...form.tree,
    box: form.tree.box.slice(),
    corner: form.tree.corner.slice(),
  };
  return {
    ...form,
    tree,
    closed: slot.shape.stated.closed,
    error: slot.error,
    rounding: Infinity,
    labels: slot.labels,
    positions: slot.part?.positions ?? new Float64Array(slot.local.length),
    nearest:
      slot.part?.nearest ??
      AutoMovieGeometrySurfaceTreeOperations.prepareNearestSurfaceSearch(tree),
    regionOf: slot.part?.regionOf ?? new Int32Array(slot.local.length / 3),
  };
}
