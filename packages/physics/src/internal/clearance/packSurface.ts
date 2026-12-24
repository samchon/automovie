import type { IClearanceSurface } from "./IClearanceSurface";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { belowSurface } from "./belowSurface";
import { insideSurface } from "./insideSurface";

/** Take the triangles of a solid in the form in which distances are read. */
export function packSurface(
  solid: IClearanceSurface["solid"],
  tree: Float64Array,
): IClearanceSurface {
  const vertices: Float64Array = tree.subarray(
    SURFACE_TREE_HEADER + 8 * tree[0]!,
  );
  return {
    type: "surface",
    solid,
    tree,
    corners: {
      count: vertices.length / 3,
      vertices,
      radius: 0,
      centre: tree.subarray(1, 4),
      reach: tree[4]!,
    },
    closed: solid.kind === "terrain" ? true : solid.closed,
    holds: solid.kind === "terrain" ? belowSurface : insideSurface,
    spread: tree[5]!,
    floor: solid.kind === "terrain" ? tree[SURFACE_TREE_HEADER + 1]! : null,
  };
}
