import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseThreadMatter } from "./ILooseThreadMatter";
import type { IPreparedSheetBend } from "./IPreparedSheetBend";
import type { IPreparedSheetMatter } from "./IPreparedSheetMatter";
import { readSheetGives } from "./readSheetGives";

/**
 * Prepare fold indices, thread coefficients and triangle masks for one rest shape.
 */
export function prepareSheetMatter(
  { fabrics }: Pick<ILooseMeshes.ISheet, "fabrics">,
  { areas, threads, single, first, folds, curvatures }: ILooseSheet,
  work?: ILooseCase["work"],
): IPreparedSheetMatter {
  work?.debit("operations", areas.length + threads.length);
  const singleMask: Uint8Array = new Uint8Array(areas.length);
  const single0: readonly number[] = single[0];
  for (let i: number = 0; i < single0.length; ++i)
    singleMask[single0[i]!] = singleMask[single0[i]!]! | 1;
  const single1: readonly number[] = single[1];
  for (let i: number = 0; i < single1.length; ++i)
    singleMask[single1[i]!] = singleMask[single1[i]!]! | 2;

  const preparedThreads: (IPreparedSheetMatter.IThread | null)[] = new Array(
    threads.length,
  );
  const matters: (ILooseThreadMatter | null)[] = new Array(threads.length);
  for (let t: number = 0; t < threads.length; ++t) {
    const { across, facets } = threads[t]!;
    let hasOrthotropic: boolean = false;
    for (let e: number = 0; e < facets.length && !hasOrthotropic; ++e) {
      work?.debit("operations");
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
    const edgeCount: number = facets.length;
    const gives: Float64Array = new Float64Array(edgeCount);
    const retardations: Float64Array = new Float64Array(edgeCount);
    const wholes: Float64Array = new Float64Array(edgeCount);
    const wear: Float64Array = new Float64Array(edgeCount);
    work?.debit("operations", edgeCount);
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
  // The points that share a bend depend on the shape. Their order determines
  // the order of the sums even when successive sweeps reverse the cells.
  const bends: IPreparedSheetMatter["bends"] = folds.length === 0 ? null : curvatures.map((
    shares: readonly ILooseSheet.ICurvature[],
    cell: number,
  ): IPreparedSheetBend | null => {
    if (shares.length === 0 || fabrics[cell]!.bend <= 0 || areas[cell] === 0)
      return null;
    const points: number[] = [];
    const seats: number[] = new Array(4 * shares.length);
    let next: number = 0;
    work?.debit("operations", shares.length);
    for (const { fold } of shares)
      for (const corner of folds[fold]!.points) {
        const point: number = first + corner;
        let index: number = points.indexOf(point);
        if (index === -1) {
          index = points.length;
          points.push(point);
        }
        seats[next++] = 3 * index;
      }
    return { points: points.slice(), seats };
  });
  return {
    bends,
    gives: fabrics.map((fabric, cell) => readSheetGives(fabric, areas[cell]!)),
    singleMask,
    threads: preparedThreads,
    matters,
  };
}
