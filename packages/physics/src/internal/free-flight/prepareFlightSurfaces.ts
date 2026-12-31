import { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";

import type { IFlightCase } from "./IFlightCase";
import type { IFlightSurface } from "./IFlightSurface";

/**
 * Give the triangles of each solid that a ball rolls on, prepared when they are first asked.
 *
 * A convex solid has neither a ridge nor a slot, and a plane ground without a depth goes on without end. Neither has a
 * search tree among the prepared links, and `null` is given for it.
 *
 * The solids are the mended ones. What is wrong with them was told when their links were prepared. One that has a tree but
 * whose triangles cannot be listed is `open`, because nothing is known of its ridges.
 */
export function prepareFlightSurfaces(
  links: IFlightCase["links"],
): IFlightCase["surfaces"] {
  const known: Map<number, IFlightSurface | "open" | null> = new Map();
  return (solid) => {
    const before: IFlightSurface | "open" | null | undefined = known.get(solid);
    if (before !== undefined) return before;
    const surface: IFlightSurface | "open" | null = read(solid);
    known.set(solid, surface);
    return surface;
  };

  function read(solid: number): IFlightSurface | "open" | null {
    const [own] = links?.links[solid + 1]?.solids ?? [];
    const [tree] = links?.trees[solid + 1] ?? [];
    if (!own || !tree) return null;
    const body: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null =
      AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(own).value;
    return body
      ? {
        body,
        work: AutoMovieGeometrySurfaceGapOperations.createSurfaceGapWorkspace([body]),
        isGround: own.kind === "terrain",
      }
      : "open";
  }
}
