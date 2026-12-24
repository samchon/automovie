import type { ISkinInfluences } from "./ISkinInfluences";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import type { VisitSkinInfluences } from "./VisitSkinInfluences";

/**
 * List the influences of `vertices` vertices without their empty slots.
 *
 * The largest weight of a vertex comes first, because the dual quaternion
 * blend turns every other rotation into its hemisphere.
 */
export function listSkinInfluences(
  visit: VisitSkinInfluences,
  vertices: number,
): ISkinInfluences {
  const firsts: Uint32Array = new Uint32Array(vertices + 1);
  const joints: number[] = [];
  const weights: number[] = [];
  const used: Set<number> = new Set();
  let first: number = 0;
  let largest: number = 0;
  let widest: number = 0;
  function add(joint: number, weight: number): void {
    if (weight > weights[largest]!) largest = weights.length;
    joints.push(joint * SKIN_JOINT_STRIDE);
    weights.push(weight);
    used.add(joint);
  }
  for (let vertex: number = 0; vertex < vertices; ++vertex) {
    first = weights.length;
    largest = first;
    visit(vertex, add);
    if (largest !== first) {
      swap(joints, first, largest);
      swap(weights, first, largest);
    }
    widest = Math.max(widest, weights.length - first);
    firsts[vertex + 1] = weights.length;
  }
  return {
    firsts,
    joints: Int32Array.from(joints),
    weights: Float64Array.from(weights),
    used: Int32Array.from(used).sort(),
    widest,
  };
}

function swap(values: number[], a: number, b: number): void {
  const kept: number = values[a]!;
  values[a] = values[b]!;
  values[b] = kept;
}
