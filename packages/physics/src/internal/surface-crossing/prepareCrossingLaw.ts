import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingLaw } from "./ICrossingLaw";

/**
 * Join what a pair always admits with what it admits now.
 *
 * Of the present allowances that name both labels the least one counts, and no place admits less
 * than the pair always does.
 *
 * @param constant Metres that the pair always admits.
 * @param present The present allowances, each with the labels of the first and of the second
 *   part that it names. Without labels it names every place of that part.
 * @param first The labels of the first part whose places count. Absent, all do.
 * @param second The same of the second one.
 */
export function prepareCrossingLaw(
  constant: number,
  present: readonly (AutoMoviePhysicsSurfaceCrossing.IJudgedAllowance | AutoMoviePhysicsSurfaceCrossing.IAllowance)[],
  first?: readonly number[],
  second?: readonly number[],
  firstPart?: number,
): ICrossingLaw {
  const rows = present.map(({ a, b, depth }) => {
    const reverse = a !== undefined && "part" in a && a.part !== firstPart;
    const left = gather(a !== undefined && "part" in a ? a.labels : a);
    const right = gather(b !== undefined && "part" in b ? b.labels : b);
    return { one: reverse ? right : left, other: reverse ? left : right, depth };
  });
  const even: boolean = rows.every(
    ({ one, other }): boolean => one === null && other === null,
  );
  function allow(label: number | null, held: number | null): number {
    let depth: number | undefined;
    for (const row of rows)
      if (names(row.one, label) && names(row.other, held)) {
        if (row.depth <= constant) return constant;
        if (depth === undefined || row.depth < depth) depth = row.depth;
      }
    return depth ?? constant;
  }
  const asked: ReadonlySet<number> | null = gather(first);
  const held: ReadonlySet<number> | null = gather(second);
  return {
    least: even ? allow(null, null) : constant,
    most: even
      ? allow(null, null)
      : rows.reduce((most: number, { depth }): number => Math.max(most, depth), constant),
    even,
    allow,
    counts:
      asked === null && held === null
        ? null
        : (label, other): boolean => names(asked, label) && names(held, other),
  };
}

function gather(labels: readonly number[] | undefined): ReadonlySet<number> | null {
  return labels === undefined ? null : new Set(labels);
}

/** Whether a set of labels names one. Without a set every place is named. */
function names(labels: ReadonlySet<number> | null, label: number | null): boolean {
  return labels === null || (label !== null && labels.has(label));
}
