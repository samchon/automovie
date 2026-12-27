import type { ILooseLag } from "./ILooseLag";
import { squared } from "./squared";

/**
 * Bring each point to its distance from the next one on the way to what holds it, from there outwards.
 *
 * @param places Three numbers for each point. They are changed.
 * @param base Rest places of all points, which tell the distances.
 */
export function keepWays(
  { points }: ILooseLag,
  places: Float64Array,
  base: Float64Array,
): void {
  for (const { point, parent } of points) {
    if (point === parent) continue;
    const [now, wanted]: readonly number[] = [places, base].map((all) =>
      Math.sqrt(
        [0, 1, 2].reduce(
          (sum, axis) => sum + squared(all[3 * point + axis] - all[3 * parent + axis]),
          0,
        ),
      ),
    );
    // From one place no direction leads away, so the point goes on from there by itself.
    if (now === 0) continue;
    for (let axis: number = 0; axis < 3; ++axis) {
      const next: number = places[3 * parent + axis];
      places[3 * point +
        axis] =
        next + ((places[3 * point +
        axis] -
        next) *
        wanted) / now;
    }
  }
}
