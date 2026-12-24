import type { IClearanceSolid } from "./IClearanceSolid";
import { placePoint } from "./placePoint";

/**
 * Find the ends of the axes about which solids turn without a change of their shape.
 *
 * A sphere gives its centre, a capsule and a cylinder both ends of their middle line.
 *
 * @returns Three numbers for each end in the frame of the link, or `null` when one of the
 *   solids has no such axis.
 */
export function findOwnAxes(
  solids: readonly IClearanceSolid[],
): Float64Array | null {
  const ends: number[] = [];
  const place: Float64Array = new Float64Array(7);
  const point: Float64Array = new Float64Array(3);
  for (const { solid } of solids) {
    if (
      solid.kind !== "sphere" &&
      solid.kind !== "capsule" &&
      solid.kind !== "cylinder"
    )
      return null;
    const { position, rotation } = solid.transform;
    place.set([
      position.x,
      position.y,
      position.z,
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    ]);
    const half: number = solid.kind === "sphere" ? 0 : solid.halfLength;
    for (const y of [-half, half]) {
      placePoint(place, 0, Float64Array.of(0, y, 0), 0, point);
      ends.push(...point);
    }
  }
  return Float64Array.from(ends);
}
