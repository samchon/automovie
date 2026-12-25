import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { IPreparedSheetMatter } from "./IPreparedSheetMatter";

/**
 * Recompute per-edge thread plastic wear once per sweep from triangle `stays`
 * into the sweep-scoped `wear` buffers of `prepared`, preserving exact
 * `readThreadMatter` area-weighted reduction order.
 */
export function updateSheetThreadWear(
  { fabrics }: Pick<ILooseMeshes.ISheet, "fabrics">,
  { areas, threads }: Pick<ILooseSheet, "areas" | "threads">,
  prepared: IPreparedSheetMatter,
  stays: Float64Array,
  onUpdateThread?: () => void,
): void {
  const prepThreads = prepared.threads;
  for (let t: number = 0; t < threads.length; ++t) {
    const prep = prepThreads[t];
    if (prep === null || prep === undefined) continue;
    if (onUpdateThread !== undefined) onUpdateThread();
    const { across, facets } = threads[t]!;
    const axisOffset: number = across ? 1 : 0;
    const wholes: Float64Array = prep.wholes;
    const outWear: Float64Array = prep.wear;
    for (let edge: number = 0; edge < facets.length; ++edge) {
      const own: readonly number[] = facets[edge]!;
      let sum: number = 0;
      for (let k: number = 0; k < own.length; ++k) {
        const cell: number = own[k]!;
        if (fabrics[cell]!.contraction !== null) continue;
        sum += areas[cell]! * stays[3 * cell + axisOffset]!;
      }
      const whole: number = wholes[edge]!;
      outWear[edge] = whole > 0 ? sum / whole : 0;
    }
  }
}
