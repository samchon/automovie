import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseMatter } from "./ILooseMatter";

/**
 * Read the edges at which a sheet rests folded.
 *
 * A side that a cut has made belongs to an edge of the rig when it lies on it. What names no edge between two
 * triangles is left out, of two angles for one edge the first counts, and none goes beyond half a turn. All
 * of this is told.
 *
 * @returns The stated radians for both ends of a side, positive where the sides from which the corners of its
 *   triangles run counterclockwise turn together, or `null` where nothing is stated.
 */
export function readRestFolds(
  report: IFindingReport,
  { part: { body, loose }, mesh: { points, weights } }: Pick<ILooseMatter, "part" | "mesh">,
  { id, triangles, folds = [] }: Pick<IAutoMovieRigLooseSheet, "id" | "triangles" | "folds">,
): (a: number, b: number) => number | null {
  if (folds.length === 0) return () => null;
  let maxPoint: number = 0;
  for (let at: number = 0; at < triangles.length; ++at)
    if (triangles[at]! > maxPoint) maxPoint = triangles[at]!;
  for (const { edges } of folds)
    for (let at: number = 0; at < edges.length; ++at)
      if (edges[at]! > maxPoint) maxPoint = edges[at]!;
  const stride: number = maxPoint + 1;
  const keyOf = (a: number, b: number): number =>
    a < b ? a * stride + b : b * stride + a;
  const met: Map<number, number> = new Map();
  for (let at: number = 0; at < triangles.length; ++at) {
    const key: number = keyOf(
      triangles[at]!,
      triangles[at % 3 === 2 ? at - 2 : at + 1]!,
    );
    met.set(key, (met.get(key) ?? 0) + 1);
  }
  const angles: Map<number, number> = new Map();
  for (const { edges, degrees } of folds) {
    const kept: number = Math.max(-180, Math.min(180, degrees));
    if (kept !== degrees)
      report.tell("range", [body, loose!, kept], "an angle from -180 to 180 degrees", `A fold of sheet "${id}" of body ${body} states ${degrees} degrees. ${kept} are taken, since cloth does not turn through itself.`, "State an angle of at most half a turn.");
    for (let at: number = 0; at + 1 < edges.length; at += 2) {
      const a: number = edges[at]!;
      const b: number = edges[at + 1]!;
      const key: number = keyOf(a, b);
      if ((met.get(key) ?? 0) < 2) {
        report.tell(
          "reference",
          [body, loose!, a, b],
          "an edge between two triangles",
          `Sheet "${id}" of body ${body} states a fold from point ${a} to point ${b}, where no two triangles meet. It is left out.`,
          "Name both ends of an edge that two triangles share.",
        );
        continue;
      }
      const known: number | undefined = angles.get(key);
      const angle: number = (kept * Math.PI) / 180;
      if (known === undefined) angles.set(key, angle);
      else if (known !== angle)
        report.tell("conflict", [body, loose!, a, b], "one angle for each edge", `Sheet "${id}" of body ${body} states two angles for the edge from point ${a} to point ${b}. The first one counts.`, "State the edge once.");
    }
  }
  return (a, b) => {
    const ends: Set<number> = new Set();
    for (const point of [a, b])
      for (let from: number = 3 * point; from < 3 * point + 3; ++from)
        if (weights[from] !== 0) ends.add(points[from]!);
    if (ends.size !== 2) return null;
    const iter = ends.values();
    const first: number = iter.next().value!;
    const second: number = iter.next().value!;
    return angles.get(keyOf(first, second)) ?? null;
  };
}
