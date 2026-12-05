import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import type { IHumanTrunkReading } from "./IHumanTrunkReading";
import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";

/**
 * A region's world-metre point and unit outward normal from a trunk reading
 * that requested it.
 * Parameter regions: The regions the reading was prepared for.
 * Parameter region: The region.
 */
export function prepareReadHumanTrunkRegion(
  regions: readonly AutoMovieHumanoidRegion[],
  region: AutoMovieHumanoidRegion,
): (reading: IHumanTrunkReading) => IHumanTrunkSurface {
  const place: number = regions.indexOf(region);
  return (reading: IHumanTrunkReading): IHumanTrunkSurface =>
    reading.surfaces[place]!;
}
