import type { IWaySite } from "./IWaySite";

/** Read how far both points are shifted against the declared way, in metres along each direction of the site. */
export function readSiteShift(
  { between, directions }: IWaySite,
  placed: Float64Array,
): readonly [number, number] {
  const [first, second] = directions.map((direction) =>
    direction.reduce(
      (sum, part, axis) => sum + part * (placed[3 + axis]! - placed[axis]! - between[axis]!),
      0,
    ),
  );
  return [first!, second!];
}
