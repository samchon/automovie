import type { IClearanceSurface } from "./IClearanceSurface";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { belowSurface } from "./belowSurface";
import { insideSurface } from "./insideSurface";
import { surfaceStarts } from "./surfaceStarts";

/** Take the triangles of a solid in the form in which distances are read. */
export function packSurface(
  solid: IClearanceSurface["solid"],
  tree: Float64Array,
): IClearanceSurface {
  /** Whether it is a ground that is solid without end below its face. */
  const endless: boolean = solid.kind === "terrain" &&
    solid.ground.depth === undefined;
  const vertices: Float64Array = tree.subarray(
    SURFACE_TREE_HEADER + 8 * tree[0]!,
  );
  let starts: Int32Array | undefined;
  return {
    type: "surface",
    solid,
    tree,
    starts: () => (starts ??= surfaceStarts(vertices)),
    corners: {
      count: vertices.length / 3,
      vertices,
      radius: 0,
      centre: tree.subarray(1, 4),
      reach: tree[4]!,
    },
    closed: solid.kind === "terrain"
      ? solid.ground.depth === undefined || solid.ground.depth > 0
      : solid.closed,
    holds: endless ? belowSurface : insideSurface,
    spread: tree[5]!,
    floor: endless ? tree[SURFACE_TREE_HEADER + 1]! : null,
  };
}
