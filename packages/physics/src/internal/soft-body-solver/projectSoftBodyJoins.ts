import type { IAutoMovieSoftBodyBoundarySample } from "@automovie/interface";

/**
 * Zero-rest-length pair constraints (Müller et al., Position Based Dynamics,
 * 2007). Both free particles receive opposite impulses. A single pin instead
 * fixes their common point. Repeating after each elastic sweep transmits
 * tension into the adjacent triangles before reconstructing velocity.
 */
export function projectSoftBodyJoins(
  id: string,
  pairs: NonNullable<IAutoMovieSoftBodyBoundarySample["joins"]>,
  predicted: Float64Array,
  inverseMass: Float64Array,
  first: boolean,
): void {
  for (const { left, right, width } of pairs) {
    const a = 3 * left;
    const b = 3 * right;
    if (first && width !== undefined && !(Math.hypot(
      predicted[a]! - predicted[b]!, predicted[a + 1]! - predicted[b + 1]!,
      predicted[a + 2]! - predicted[b + 2]!,
    ) <= width))
      throw new Error(`soft body "${id}" join ${left},${right} exceeds its opening width`);
    const l = inverseMass[left]!;
    const r = inverseMass[right]!;
    for (let j = 0; j < 3; ++j) {
      const x = predicted[a + j]!;
      const y = predicted[b + j]!;
      if (x === y) continue;
      if (!l && !r)
        throw new Error(`soft body "${id}" join ${left},${right} has conflicting pins`);
      const joint = !l ? x : !r ? y : x + (y - x) * (l / (l + r));
      if (!Number.isFinite(joint))
        throw new Error(`soft body "${id}" join ${left},${right} overflowed`);
      predicted[a + j] = joint;
      predicted[b + j] = joint;
    }
  }
}
