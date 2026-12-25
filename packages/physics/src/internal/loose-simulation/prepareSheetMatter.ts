import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseThreadMatter } from "./ILooseThreadMatter";
import type { IPreparedSheetMatter } from "./IPreparedSheetMatter";

/**
 * Prepare immutable thread stiffness/retardation/area coefficients and single-cell
 * membership bitmasks once per `(sheet, shape)` rest-shape instance.
 */
export function prepareSheetMatter(
  { fabrics }: Pick<ILooseMeshes.ISheet, "fabrics">,
  { areas, threads, single }: Pick<ILooseSheet, "areas" | "threads" | "single">,
  onBuildThread?: () => void,
): IPreparedSheetMatter {
  const singleMask: Uint8Array = new Uint8Array(areas.length);
  const single0: readonly number[] = single[0];
  for (let i: number = 0; i < single0.length; ++i)
    singleMask[single0[i]!] = singleMask[single0[i]!]! | 1;
  const single1: readonly number[] = single[1];
  for (let i: number = 0; i < single1.length; ++i)
    singleMask[single1[i]!] = singleMask[single1[i]!]! | 2;

  const preparedThreads: (IPreparedSheetMatter.IThread | null)[] = new Array(threads.length);
  const matters: (ILooseThreadMatter | null)[] = new Array(threads.length);
  for (let t: number = 0; t < threads.length; ++t) {
    const { across, facets } = threads[t]!;
    let hasOrthotropic: boolean = false;
    for (let e: number = 0; e < facets.length && !hasOrthotropic; ++e) {
      const own: readonly number[] = facets[e]!;
      for (let k: number = 0; k < own.length; ++k) {
        if (fabrics[own[k]!]!.contraction === null) {
          hasOrthotropic = true;
          break;
        }
      }
    }
    if (!hasOrthotropic) {
      preparedThreads[t] = null;
      matters[t] = null;
      continue;
    }
    if (onBuildThread !== undefined) onBuildThread();
    const edgeCount: number = facets.length;
    const gives: Float64Array = new Float64Array(edgeCount);
    const retardations: Float64Array = new Float64Array(edgeCount);
    const wholes: Float64Array = new Float64Array(edgeCount);
    const wear: Float64Array = new Float64Array(edgeCount);
    for (let edge: number = 0; edge < edgeCount; ++edge) {
      const own: readonly number[] = facets[edge]!;
      let stiffness: number = 0;
      let whole: number = 0;
      let eased: number = 0;
      let firm: number = 0;
      let firmly: number = 0;
      for (let k: number = 0; k < own.length; ++k) {
        const cell: number = own[k]!;
        const { contraction, stretch, across: other, retardation } = fabrics[cell]!;
        if (contraction !== null) continue;
        const area: number = areas[cell]!;
        const stiff: number | null = across ? other : stretch;
        if (stiff === null) {
          firm += area;
          firmly += area * retardation;
        } else {
          stiffness += area * stiff;
          eased += area * stiff * retardation;
        }
        whole += area;
      }
      wholes[edge] = whole;
      gives[edge] = firm > 0 ? 0 : 1 / stiffness;
      retardations[edge] = firm > 0
        ? firmly / firm
        : stiffness > 0
          ? eased / stiffness
          : 0;
    }
    preparedThreads[t] = { gives, retardations, wholes, wear };
    matters[t] = { gives, retardations, wear };
  }
  return { singleMask, threads: preparedThreads, matters };
}
