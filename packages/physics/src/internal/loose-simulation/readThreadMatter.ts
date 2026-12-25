import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseThread } from "./ILooseThread";
import type { ILooseThreadMatter } from "./ILooseThreadMatter";

/**
 * Read what each edge of a thread is made of. The triangles beside an edge share its strain, so their
 * resistances add up, and so does what each of them resists the rate of the strain. What stayed of theirs counts by
 * their areas.
 *
 * @param sheet The sheet at its present rest shape.
 * @param wear Three numbers for each of its triangles.
 */
export function readThreadMatter(
  { fabrics }: Pick<ILooseMeshes.ISheet, "fabrics">,
  { areas }: ILooseSheet,
  { across, facets }: ILooseThread,
  wear: Float64Array,
): ILooseThreadMatter {
  const out: ILooseThreadMatter = {
    gives: new Float64Array(facets.length),
    retardations: new Float64Array(facets.length),
    wear: new Float64Array(facets.length),
  };
  for (const [edge, own] of facets.entries()) {
    let [stiffness, whole]: [number, number] = [0, 0];
    /** Each retardation times its resistance, and of what cannot be stretched times its area. */
    let [eased, firm, firmly]: [number, number, number] = [0, 0, 0];
    for (const cell of own) {
      // Matter that is alike in all directions is stretched by its triangles.
      const { contraction, stretch, across: other, retardation } = fabrics[cell];
      if (contraction !== null) continue;
      const stiff: number | null = across ? other : stretch;
      if (stiff === null) {
        firm += areas[cell];
        firmly += areas[cell] * retardation;
      } else {
        stiffness += areas[cell] * stiff;
        eased += areas[cell] * stiff * retardation;
      }
      whole += areas[cell];
      out.wear[edge] += areas[cell] * wear[3 * cell + Number(across)];
    }
    if (whole > 0) out.wear[edge] /= whole;
    out.gives[edge] = firm > 0 ? 0 : 1 / stiffness;
    out.retardations[edge] = firm > 0
      ? firmly / firm
      : stiffness > 0
        ? eased / stiffness
        : 0;
  }
  return out;
}
