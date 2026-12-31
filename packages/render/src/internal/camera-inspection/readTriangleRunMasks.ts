import type { Ray } from "three";

import { meetsTriangleRun } from "./meetsTriangleRun";
import { meetsTriangleRunParent } from "./meetsTriangleRunParent";

/**
 * For each triangle run, the rays of a packet that can meet it: bit `k` of a run's
 * mask stands for ray `k`.
 *
 * The rays go down the hierarchy together. A node keeps the rays that can meet its
 * box, and its descendants are read only while some ray remains, so runs that no ray
 * comes near cost nothing. A run is judged by the same test as for one ray alone.
 *
 * @param runs The boxes of the runs, in drawn order.
 * @param tree Their hierarchy, from `buildTriangleRunHierarchy`.
 * @param rays At most sixteen rays in the space of the runs.
 */
export function readTriangleRunMasks(
  runs: Float64Array,
  tree: Float64Array,
  rays: readonly Ray[],
): Uint16Array {
  const masks: Uint16Array = new Uint16Array(runs.length / 6);
  function keep(
    boxes: Float64Array,
    at: number,
    mask: number,
    meets: typeof meetsTriangleRun,
  ): number {
    let alive: number = 0;
    for (let k: number = 0; k < rays.length; ++k) {
      if ((mask & (1 << k)) === 0) continue;
      const { origin, direction } = rays[k]!;
      if (
        meets(boxes, at, origin.x, origin.y, origin.z, direction.x, direction.y, direction.z)
      )
        alive |= 1 << k;
    }
    return alive;
  }
  function visit(node: number, from: number, to: number, mask: number): void {
    if (to - from === 1) {
      masks[from] = keep(runs, 6 * from, mask, meetsTriangleRun);
      return;
    }
    const alive: number = keep(tree, 6 * node, mask, meetsTriangleRunParent);
    if (alive === 0) return;
    const mid: number = (from + to) >>> 1;
    visit(node + 1, from, mid, alive);
    visit(node + 2 * (mid - from), mid, to, alive);
  }
  visit(0, 0, masks.length, (1 << rays.length) - 1);
  return masks;
}
