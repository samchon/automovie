import type { ILooseMatter } from "./ILooseMatter";

/**
 * Read what lies on the points of a loose part, such as a pendant or a badge.
 *
 * Its mass counts at the points that carry it, by their weights. Points of a part that was cut keep their
 * numbers, so what lay there stays with them.
 */
export function loadPoints(
  { declared, count }: Pick<ILooseMatter, "declared" | "count">,
): ILoad {
  const [masses, reaches]: readonly Float64Array[] = [
    new Float64Array(count),
    new Float64Array(count),
  ];
  for (const { points, mass = 0, reach = 0 } of declared.carries ?? [])
    for (const { index, weight } of points) {
      if (index >= count || weight <= 0) continue;
      masses[index] += weight * Math.max(0, mass);
      reaches[index] = Math.max(reaches[index], reach);
    }
  return { masses, reaches };
}

/** What lies on the points of a loose part. */
interface ILoad {
  /** Kilograms on each point. */
  readonly masses: Float64Array;

  /** Metres that it keeps other things away from each point. */
  readonly reaches: Float64Array;
}
