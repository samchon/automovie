import type {
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryCriticalBracketsPreparation,
  IAutoMovieRecoveryMeshSections,
} from "@automovie/interface";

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
 */
export function prepareRecoveryCriticalBrackets(
  criticals: IAutoMovieMeshCriticalVertex[],
  heights: readonly number[],
  levels: Set<number>,
  diagnostics: string[],
  topologyGaps: IAutoMovieRecoveryMeshSections["topologyGaps"],
): IAutoMovieRecoveryCriticalBracketsPreparation.IResult {
  const unsupportedVertices: Set<number> = new Set();
  const bracketed: IAutoMovieRecoveryCriticalBracketsPreparation.IResult["bracketed"] = [];
  const ends: number[] = [
    ...new Set([...heights, ...criticals.map((
      { level }: IAutoMovieMeshCriticalVertex,
    ): number => level)]),
  ].sort((a: number, b: number): number => a - b);
  const places: Map<number, number> = new Map(
    ends.map((height: number, i: number): [number, number] => [height, i]),
  );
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
    const lower: number | undefined = ends[at - 1],
      upper: number | undefined = ends[at + 1];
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
    levels.add(before);
    levels.add(after);
    bracketed.push({ event, before, after });
    if (!event.manifold && !event.border)
      refuse(event, before, after, `The faces around the vertex at ${event.level} mm form neither a closed nor an open fan`);
  }
  // Critical bracket cuts replace nominal stations inside their physical interval.
  // Their incident loop numbers therefore address the actual adjacent saved pair.
  for (const bracket of bracketed)
    for (const level of levels)
      if (level > bracket.before && level < bracket.after) levels.delete(level);
  return { unsupportedVertices, bracketed };
}
