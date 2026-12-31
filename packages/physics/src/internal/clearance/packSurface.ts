import type { IClearanceSurface } from "./IClearanceSurface";
import type { IIndexedCorners } from "./IIndexedCorners";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { belowSurface } from "./belowSurface";
import { firstCorners } from "./firstCorners";
import { insideSurface } from "./insideSurface";
import { surfaceStarts } from "./surfaceStarts";
import { upperHypot3 } from "./upperHypot3";
import { upperSum } from "./upperSum";

/** Take the triangles of a solid in the form in which distances are read. */
export function packSurface(
  solid: IClearanceSurface["solid"],
  tree: IIndexedCorners,
): IClearanceSurface {
  /** Whether it is a ground that is solid without end below its face. */
  const endless: boolean = solid.kind === "terrain" &&
    solid.ground.depth === undefined;
  const vertices: Float64Array = tree.subarray(
    SURFACE_TREE_HEADER + 8 * tree[0]!,
  );
  let starts: Int32Array | undefined;
  let firsts: Int32Array | undefined;
  function leaders(): Int32Array {
    firsts ??= firstCorners(vertices);
    return firsts;
  }
  const position = solid.kind === "mesh" ? solid.transform.position : undefined;
  const origin = position && (position.x || position.y || position.z)
    ? Float64Array.of(position.x, position.y, position.z) : undefined;
  const local = {
    count: vertices.length / 3, vertices, radius: 0,
    centre: tree.subarray(1, 4), reach: tree[4]!,
    ...(tree.mesh && { tree, turns: tree.mesh.turns, turnError: tree.mesh.turnError }),
  };
  return {
    type: "surface",
    solid,
    tree,
    starts: () => {
      starts ??= surfaceStarts(vertices, leaders().slice());
      return starts;
    },
    firsts: leaders,
    // The link-frame ball is also used by ground and compound queries.
    // Keep every packed feature relative to the original translation.
    corners: origin ? {
      ...local, origin, corners: vertices, local, centre: origin,
      reach: upperSum(local.reach, upperHypot3(tree[1]!, tree[2]!, tree[3]!)),
    } : local,
    closed: solid.kind === "terrain"
      ? solid.ground.depth === undefined || solid.ground.depth > 0
      : solid.closed,
    holds: endless ? belowSurface : insideSurface,
    spread: tree[5]!,
    floor: endless ? tree[SURFACE_TREE_HEADER + 1]! : null,
  };
}
