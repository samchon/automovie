import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";

import type { IImpactShare } from "./IImpactShare";

/**
 * Separate rows before building their inverse mass matrices. A body that reads a
 * speed can receive a change from a different row even if it ignores this push.
 * The world and bodies without any movable axes cannot carry such a change.
 *
 * @param count Number of bodies.
 * @param touches Number of touches, three rows each before the other rows.
 * @returns Original row numbers in order within each group, in body order.
 */
export function groupImpactRows(
  count: number,
  touches: number,
  rows: readonly (readonly IImpactShare[])[],
): readonly (readonly [label: number, indices: readonly number[]])[] {
  const labels: readonly number[] = AutoMovieGeometryDisjointSetOperations.labelDisjointSet(
    count,
    rows.flatMap((sides) => {
      const [a, b] = sides.filter(({ read }) => read.length > 0);
      return a && b ? [[a.body, b.body] as const] : [];
    }),
  );
  const groups: Map<number, number[]> = new Map();
  for (const label of labels) if (!groups.has(label)) groups.set(label, []);
  for (const [index, sides] of rows.entries()) {
    const body: IImpactShare | undefined = sides.find(
      ({ read }) => read.length > 0,
    );
    // Fixed sides still report the arriving speed and an impossible hold.
    const label: number = body
      ? labels[body.body]!
      : -1 - (index < 3 * touches ? Math.floor(index / 3) : index);
    const indices: number[] | undefined = groups.get(label);
    if (indices) indices.push(index);
    else groups.set(label, [index]);
  }
  return [...groups].filter(([, indices]) => indices.length > 0);
}
