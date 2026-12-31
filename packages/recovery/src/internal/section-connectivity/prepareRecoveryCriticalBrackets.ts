import type {
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryCriticalBracketsPreparation,
  IAutoMovieRecoveryMeshSections,
} from "../contracts";

import { indexRecoveryCriticalHeights } from "./indexRecoveryCriticalHeights";

/**
 * Put one cut below and one above each critical height, in millimetres.
 *
 * The curves of a mesh change only at heights of its vertices, so every height
 * between two neighbouring ones shows the same curves. The middle is farthest
 * from both. Beyond the last height the other side's distance is taken. A vertex
 * whose faces form neither a closed nor an open fan, or that has no number between itself
 * and its neighbour, stays unsupported with a diagnostic.
 *
 * @param criticals The critical vertices.
 * @param heights Every height that ends such an interval: those of the vertices
 *   and any bound of the caller.
 * @param levels The planned cuts. The brackets are added, and cuts inside them
 *   are taken out.
 * @param diagnostics Receives one line for each unsupported vertex.
 * @param topologyGaps Receives the bracket of each unsupported vertex.
 * @param bounds Extra heights of the current slab or seed, in millimetres.
 */
export function prepareRecoveryCriticalBrackets(
  criticals: IAutoMovieMeshCriticalVertex[],
  heights: readonly number[] | ReturnType<typeof indexRecoveryCriticalHeights>,
  levels: Set<number> | null,
  diagnostics: string[],
  topologyGaps: IAutoMovieRecoveryMeshSections["topologyGaps"],
  bounds: readonly number[] = [],
): IAutoMovieRecoveryCriticalBracketsPreparation.IResult {
  const unsupportedVertices: Set<number> = new Set();
  const bracketed: IAutoMovieRecoveryCriticalBracketsPreparation.IResult["bracketed"] = [];
  const { ends, places } = "places" in heights
    ? heights
    : indexRecoveryCriticalHeights([
        ...heights,
        ...criticals.map(({ level }: IAutoMovieMeshCriticalVertex): number => level),
      ]);
  function refuse(
    event: IAutoMovieMeshCriticalVertex,
    before: number,
    after: number,
    reason: string,
  ): void {
    diagnostics.push(reason);
    unsupportedVertices.add(event.vertex);
    topologyGaps.push({ beforeMm: before, afterMm: after, reason });
  }
  for (const event of criticals) {
    const at: number = places.get(event.level)!;
    let lower: number | undefined = ends[at - 1],
      upper: number | undefined = ends[at + 1];
    for (const bound of bounds) {
      if (bound < event.level && (lower === undefined || bound > lower))
        lower = bound;
      if (bound > event.level && (upper === undefined || bound < upper))
        upper = bound;
    }
    const below: number = lower === undefined
      ? upper! - event.level
      : event.level - lower,
      above: number = upper === undefined ? below : upper - event.level;
    const before: number = event.level - below / 2,
      after: number = event.level + above / 2;
    if (
      before === event.level ||
      after === event.level ||
      before === lower ||
      after === upper
    ) {
      refuse(
        event,
        lower ?? before,
        upper ?? after,
        `No height between ${event.level} mm and its neighbour`,
      );
      continue;
    }
    levels?.add(before);
    levels?.add(after);
    bracketed.push({ event, before, after });
    if (!event.manifold && !event.border)
      refuse(event, before, after, `The faces around the vertex at ${event.level} mm form neither a closed nor an open fan`);
  }
  // Critical bracket cuts replace nominal stations inside their physical interval.
  // Their incident loop numbers therefore address the actual adjacent saved pair.
  if (levels && bracketed.length > 0) {
    const ordered = bracketed.slice().sort((a, b): number => a.before - b.before);
    let cursor: number = 0;
    let through: number = -Infinity;
    for (const level of [...levels].sort((a, b): number => a - b)) {
      while (cursor < ordered.length && ordered[cursor]!.before < level) {
        through = Math.max(through, ordered[cursor]!.after);
        ++cursor;
      }
      if (level < through) levels.delete(level);
    }
  }
  return { unsupportedVertices, bracketed };
}
