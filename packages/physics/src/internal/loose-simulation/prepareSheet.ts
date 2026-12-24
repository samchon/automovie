import type { AutoMovieVector3Tuple, IAutoMovieRigLooseSheet } from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseFacet } from "./ILooseFacet";
import type { ILooseMate } from "./ILooseMate";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseSheet } from "./ILooseSheet";
import { foldFacets } from "./foldFacets";
import { isLaidFlat } from "./isLaidFlat";
import { layFacets } from "./layFacets";
import { layThreads } from "./layThreads";
import { listThreads } from "./listThreads";
import { pairFacets } from "./pairFacets";

/**
 * Read what the shape of a sheet without strain tells: areas, stretch along both threads, bends and
 * the rows of edges along the threads.
 *
 * It is that of its flat pieces where they are stated, and of its rest places else. What cannot be
 * read is told, and the rest places or an even matter count in its place.
 *
 * @reference Baraff and Witkin, Large steps in cloth simulation, SIGGRAPH 1998, section 4.2: the
 *   stretch along both threads as a sum over the corners.
 */
export function prepareSheet(report: IFindingReport, matter: ILooseMatter, sheet: IAutoMovieRigLooseSheet): ILooseSheet {
  const { part: { body, loose }, mesh: { parents } } = matter;
  const { id, flat, thread, triangles } = sheet;
  const lies: boolean = isLaidFlat(sheet);
  if (flat !== undefined && !lies)
    report.tell("range", [body, loose!, flat.length], `${2 * triangles.length} finite numbers`, `The flat shape of sheet "${id}" of body ${body} does not give x and y of three corners for each triangle. Its rest places count as its shape without strain.`, "State six numbers for each triangle.");
  const facets: readonly ILooseFacet[] = layFacets(sheet, matter);
  const empty: readonly number[] = facets.flatMap(({ area }, facet) => (area > 0 && area < Infinity ? [] : [facet]));
  if (empty.length > 0)
    report.tell("range", [body, loose!, ...empty], "triangles with an area", `Triangles ${empty.join(", ")} of sheet "${id}" of body ${body} have no area without strain. They have no mass and resist nothing.`, "Leave them out, or keep their corners apart.");

  const fits: boolean = thread === undefined || thread.length === triangles.length;
  const stated: readonly (AutoMovieVector3Tuple | null)[] = Array.from(parents, (cell) => (thread && fits ? [thread[3 * cell], thread[3 * cell + 1], thread[3 * cell + 2]] : null));
  const lost: number = fits && thread ? stated.findIndex((one, facet) => {
    const { normal, area } = facets[facet];
    const [x, y, z]: AutoMovieVector3Tuple = one!;
    return area > 0 && !((y * normal[2] - z * normal[1]) ** 2 + (z * normal[0] - x * normal[2]) ** 2 + (x * normal[1] - y * normal[0]) ** 2 > 0);
  }) : -1;
  if (!fits || lost >= 0)
    report.tell("range", [body, loose!, fits ? parents[lost] : thread!.length], "a direction in the plane of each triangle", `The thread of sheet "${id}" of body ${body} ${fits ? `has no direction in the plane of triangle ${parents[lost]}. It goes on there from the triangles beside it` : "does not give three numbers for each triangle. It is laid along the rows of the mesh"}.`, "State a direction in each triangle.");

  const mates: readonly (readonly ILooseMate[])[] = pairFacets(facets);
  const threads: readonly AutoMovieVector3Tuple[] = layThreads(facets, stated, mates);
  const slopes: Float64Array = new Float64Array(6 * facets.length);
  for (const [facet, { corners, normal: [nx, ny, nz], area }] of facets.entries()) {
    if (area === 0) continue;
    const [ux, uy, uz]: AutoMovieVector3Tuple = threads[facet];
    const [vx, vy, vz]: AutoMovieVector3Tuple = [ny * uz - nz * uy, nz * ux - nx * uz, nx * uy - ny * ux];
    for (let corner: number = 0; corner < 3; ++corner) {
      // The share of a corner grows straight away from the side across from it.
      const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [corners[(corner + 1) % 3], corners[(corner + 2) % 3]];
      const [x, y, z]: AutoMovieVector3Tuple = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      const [gx, gy, gz]: AutoMovieVector3Tuple = [ny * z - nz * y, nz * x - nx * z, nx * y - ny * x];
      slopes[6 * facet + 2 * corner] = (gx * ux + gy * uy + gz * uz) / (2 * area);
      slopes[6 * facet + 2 * corner + 1] = (gx * vx + gy * vy + gz * vz) / (2 * area);
    }
  }
  return {
    ...matter, sheet, slopes, areas: Float64Array.from(facets, ({ area }) => area),
    ...(sheet.bend > 0 ? foldFacets(facets, threads, mates, lies) : { folds: [], curvatures: facets.map(() => []) }),
    ...listThreads(facets, threads),
  };
}
