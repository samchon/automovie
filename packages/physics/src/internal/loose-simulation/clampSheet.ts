import type { ILooseFacet } from "./ILooseFacet";
import type { ILooseSheet } from "./ILooseSheet";
import { foldFacets } from "./foldFacets";
import { isLaidFlat } from "./isLaidFlat";
import { layFacets } from "./layFacets";
import { pairFacets } from "./pairFacets";
import { readThread } from "./readThread";

/**
 * Give the folds at the clamps of a sheet at its declared shape their stiffness.
 *
 * The curvatures take the place of the old ones. The folds, their angles and the matter stay.
 *
 * @param held Whether something holds all corners of each triangle, as `listHeldCells` tells it.
 */
export function clampSheet(sheet: ILooseSheet, held: readonly boolean[]): ILooseSheet {
  const facets: readonly ILooseFacet[] = layFacets(sheet.sheet, sheet);
  const { curvatures } = foldFacets(
    facets,
    facets.map((facet, cell) => readThread(facet, sheet.slopes, cell)),
    pairFacets(facets),
    isLaidFlat(sheet.sheet),
    undefined,
    held,
  );
  return { ...sheet, curvatures };
}
