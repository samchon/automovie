import type {
  AutoMovieVector3Tuple,
  IAutoMovieRigLooseSheet,
} from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseFabric } from "./ILooseFabric";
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
    report.tell("range", [body, loose!, flat.length], `${2 * triangles.length} numbers`, `The flat shape of sheet "${id}" of body ${body} does not give x and y of three corners for each triangle. Its rest places count as its shape without strain.`, "State six numbers for each triangle.");
  const facets: readonly ILooseFacet[] = layFacets(sheet, matter);
  // Detect overflow in the area calculated from a rest triangle.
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
  const lost: number = fits && thread
    ? stated.findIndex((one, facet) => {
        const { normal, area } = facets[facet];
        const [x, y, z]: AutoMovieVector3Tuple = one!;
        const a = y * normal[2] - z * normal[1];
        const b = z * normal[0] - x * normal[2];
        const c = x * normal[1] - y * normal[0];
        return area > 0 && a * a + b * b + c * c === 0;
      })
    : -1;
  if (!fits || lost >= 0)
    report.tell("range", [body, loose!, fits ? parents[lost] : thread!.length], "a direction in the plane of each triangle", `The thread of sheet "${id}" of body ${body} ${fits ? `has no direction in the plane of triangle ${parents[lost]}. It goes on there from the triangles beside it` : "does not give three numbers for each triangle. It is laid along the rows of the mesh"}.`, "State a direction in each triangle.");

  const mates: readonly (readonly ILooseMate[])[] = pairFacets(facets);
  const threads: readonly AutoMovieVector3Tuple[] = layThreads(
    facets,
    stated,
    mates,
  );
  const fabrics = listFabrics(sheet, parents);
  const bends: boolean = fabrics.some(({ bend }) => bend > 0);
  return {
    ...matter,
    sheet,
    fabrics,
    slopes: slopeFacets(facets, threads),
    areas: Float64Array.from(facets, ({ area }) => area),
    ...(bends ? foldFacets(facets, threads, mates, lies, readRestFolds(report, matter, sheet)) : { folds: [], curvatures: facets.map(() => []) }),
    ...listThreads(facets, threads, fabrics.some(({ contraction }) => contraction === null) ? fabrics : undefined),
  };
}

/** A cut changes the areas but each new triangle belongs to the run of its parent. */
function listFabrics(
  sheet: IAutoMovieRigLooseSheet,
  parents: Uint32Array,
): readonly ILooseFabric[] {
  const plain: ILooseFabric = readFabric(sheet, 0, null);
  const panels = sheet.panels;
  if (!panels?.length)
    return new Array<ILooseFabric>(parents.length).fill(plain);
  const total: number = Math.ceil(sheet.triangles.length / 3);
  const byParent: ILooseFabric[] = new Array<ILooseFabric>(total);
  for (const run of panels) {
    const { from, count } = run;
    const last: number = Math.min(total, from + count);
    const fabric: ILooseFabric = readFabric(sheet, from, run);
    for (let cell: number = Math.max(0, Math.ceil(from)); cell < last; ++cell)
      byParent[cell] ??= fabric;
  }
  return Array.from(parents, (cell) => byParent[cell] ?? plain);
}
