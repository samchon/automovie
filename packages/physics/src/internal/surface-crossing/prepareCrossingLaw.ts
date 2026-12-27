import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingLaw } from "./ICrossingLaw";

/**
 * Join what a pair always admits with what it admits now.
 *
 * Of the present allowances that name the pair and both labels the least one counts, and no
 * place admits less than the pair always does.
 *
 * @param first Number of the part whose label is asked first.
 * @param constant Metres that the pair always admits.
 * @param present The present allowances of this pair, in either order of its parts.
 */
export function prepareCrossingLaw(
  first: number,
  constant: number,
  present: readonly AutoMoviePhysicsSurfaceCrossing.IAllowance[],
): ICrossingLaw {
  const rows = present.map(({ a, b, depth }) => {
    const [one, other] = a.part === first ? [a, b] : [b, a];
    return {
      one: one.labels === undefined ? null : new Set(one.labels),
      other: other.labels === undefined ? null : new Set(other.labels),
      depth,
    };
  });
  const even: boolean = rows.every(
    ({ one, other }): boolean => one === null && other === null,
  );
  function allow(label: number | null, held: number | null): number {
    let depth: number = Infinity;
    for (const row of rows)
      if (admits(row.one, label) && admits(row.other, held)) depth = Math.min(depth, row.depth);
    return depth === Infinity ? constant : Math.max(constant, depth);
  }
  return { least: even ? allow(null, null) : constant, even, allow };
}

/** Whether an allowance speaks of a label. One without labels speaks of every place. */
function admits(labels: ReadonlySet<number> | null, label: number | null): boolean {
  return labels === null || (label !== null && labels.has(label));
}
