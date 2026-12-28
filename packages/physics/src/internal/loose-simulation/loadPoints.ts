import type { ILooseMatter } from "./ILooseMatter";

/**
 * Read what lies on the points of a loose part, such as a pendant or a badge.
 *
 * Its mass counts at the points that carry it, by their weights. Points of a part that was cut keep their
 * numbers, so what lay there stays with them.
 */
export function loadPoints(
  { declared, count, first }: Pick<ILooseMatter, "declared" | "count" | "first">,
  loads: Float64Array,
  masses: Float64Array,
  radii: Float64Array,
): void {
  for (const { points, mass = 0, reach = 0 } of declared.carries ?? [])
    for (const { index, weight } of points) {
      if (index >= count || weight <= 0) continue;
      const point = first + index;
      loads[point] += weight * Math.max(0, mass);
      radii[point] = Math.max(radii[point], reach);
    }
  // Preserve the order of summation for several loads at one point.
  for (let point = first; point < first + count; ++point)
    masses[point] += loads[point];
}
