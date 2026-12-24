import type { ISkinInfluences } from "./ISkinInfluences";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import type { VisitSkinInfluences } from "./VisitSkinInfluences";

/**
 * List the influences of `vertices` vertices without their empty slots.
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
  let widest: number = 0;
  function add(joint: number, weight: number): void {
    joints.push(joint * SKIN_JOINT_STRIDE);
    weights.push(weight);
    used.add(joint);
  }
  for (let vertex: number = 0; vertex < vertices; ++vertex) {
    first = weights.length;
    visit(vertex, add);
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

