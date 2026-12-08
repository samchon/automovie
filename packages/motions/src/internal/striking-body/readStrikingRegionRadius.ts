import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * Read the physical region extent in metres. A missing extent is a body
 * construction error.
 */
export function readStrikingRegionRadius(
  body: IAutoMovieMotionHumanBody,
  region: AutoMovieHumanoidRegion,
): number {
  const extent: number | undefined = body.surfaces.regions[region].radius;
  if (extent === undefined)
    throw new Error(
      `The body's surface table gives the region ${region} no extent`,
    );
  return extent;
}
