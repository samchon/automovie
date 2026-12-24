import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseThread } from "./ILooseThread";

/**
 * Read what each edge of a thread is made of. The triangles beside an edge share its strain, so their
 * resistances add up, and what stayed of theirs counts by their areas.
 *
 * @param sheet The sheet at its present rest shape.
 * @param wear Three numbers for each of its triangles.
 */
export function readThreadMatter(
  { fabrics }: Pick<ILooseMeshes.ISheet, "fabrics">,
  { areas }: ILooseSheet,
  { across, facets }: ILooseThread,
  wear: Float64Array,
): IThreadMatter {
  const out: IThreadMatter = {
    gives: new Float64Array(facets.length),
    wear: new Float64Array(facets.length),
  };
  for (const [edge, own] of facets.entries()) {
    let [stiffness, whole]: [number, number] = [0, 0];
    for (const cell of own) {
      // Matter that is alike in all directions is stretched by its triangles.
      if (fabrics[cell].contraction !== null) continue;
      stiffness +=
        areas[cell] * ((across ? fabrics[cell].across : fabrics[cell].stretch) ??
        Infinity);
      whole += areas[cell];
      out.wear[edge] += areas[cell] * wear[3 * cell + Number(across)];
    }
    if (whole > 0) out.wear[edge] /= whole;
    out.gives[edge] = 1 / stiffness;
  }
  return out;
}

/** What of the matter beside a thread counts for each of its edges. */
interface IThreadMatter {
  /** Strain for each newton metre. */
  readonly gives: Float64Array;

  /** Strain that stays. */
  readonly wear: Float64Array;
}
