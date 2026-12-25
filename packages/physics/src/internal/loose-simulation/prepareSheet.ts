import type {
  AutoMovieVector3Tuple,
  IAutoMovieRigLooseSheet,
} from "@automovie/interface";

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
import { readFabric } from "./readFabric";
import { readRestFolds } from "./readRestFolds";
import { slopeFacets } from "./slopeFacets";

/**
 * Read what the shape of a sheet without strain tells: areas, stretch along both threads, bends and
 * the rows of edges along the threads.
 *
 * It is that of its flat pieces where they are stated, and of its rest places else. An edge that
 * states its angle rests at it in both. What cannot be read is told, and the rest places or an even
 * matter count in its place.
 */
export function prepareSheet(
  report: IFindingReport,
  matter: ILooseMatter,
  sheet: IAutoMovieRigLooseSheet,
): ILooseSheet {
  const { part: { body, loose }, mesh: { parents } } = matter;
  const { id, flat, thread, triangles } = sheet;
  const lies: boolean = isLaidFlat(sheet);
  if (flat !== undefined && !lies)
    report.tell("range", [body, loose!, flat.length], `${2 * triangles.length} finite numbers`, `The flat shape of sheet "${id}" of body ${body} does not give x and y of three corners for each triangle. Its rest places count as its shape without strain.`, "State six numbers for each triangle.");
  const facets: readonly ILooseFacet[] = layFacets(sheet, matter);
  const empty: readonly number[] = facets.flatMap(
    ({ area }, facet) => (area > 0 && area < Infinity ? [] : [facet]),
  );
  if (empty.length > 0)
    report.tell("range", [body, loose!, ...empty], "triangles with an area", `Triangles ${empty.join(", ")} of sheet "${id}" of body ${body} have no area without strain. They have no mass and resist nothing.`, "Leave them out, or keep their corners apart.");

  const fits: boolean = thread === undefined ||
    thread.length === triangles.length;
  const stated: readonly (AutoMovieVector3Tuple | null)[] = Array.from(
    parents,
    (cell) => (thread && fits
      ? [thread[3 * cell], thread[3 * cell + 1], thread[3 * cell + 2]]
      : null),
  );
  const lost: number = fits && thread ? stated.findIndex((one, facet) => {
    const { normal, area } = facets[facet];
    const [x, y, z]: AutoMovieVector3Tuple = one!;
    return area > 0 && !((y * normal[2] - z * normal[1]) ** 2 + (z * normal[0] - x * normal[2]) ** 2 + (x * normal[1] - y * normal[0]) ** 2 > 0);
  }) : -1;
  if (!fits || lost >= 0)
    report.tell("range", [body, loose!, fits ? parents[lost] : thread!.length], "a direction in the plane of each triangle", `The thread of sheet "${id}" of body ${body} ${fits ? `has no direction in the plane of triangle ${parents[lost]}. It goes on there from the triangles beside it` : "does not give three numbers for each triangle. It is laid along the rows of the mesh"}.`, "State a direction in each triangle.");

  const mates: readonly (readonly ILooseMate[])[] = pairFacets(facets);
  const threads: readonly AutoMovieVector3Tuple[] = layThreads(
    facets,
    stated,
    mates,
  );
  const bends: boolean = parents.some(
    (cell) => readFabric(sheet, cell).bend > 0,
  );
  return {
    ...matter,
    sheet,
    slopes: slopeFacets(facets, threads),
    areas: Float64Array.from(facets, ({ area }) => area),
    ...(bends ? foldFacets(facets, threads, mates, lies, readRestFolds(report, matter, sheet)) : { folds: [], curvatures: facets.map(() => []) }),
    ...listThreads(facets, threads),
  };
}
