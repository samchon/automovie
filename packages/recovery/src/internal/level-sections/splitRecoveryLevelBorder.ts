import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";

/**
 * Divide a border line where other curves of its height leave or join it.
 *
 * Each piece then runs along one other curve over its whole length, or along
 * none.
 *
 * @param border The line.
 * @param junctions The numbers of the points where curves part.
 */
export function splitRecoveryLevelBorder(
  border: IRecoveryLevelContour,
  junctions: ReadonlySet<number>,
): IRecoveryLevelContour[] {
  const { closed, nodes, points, faces }: IRecoveryLevelContour = border;
  const count: number = nodes.length;
  const breaks: number[] = nodes.flatMap((node: number, i: number): number[] =>
    junctions.has(node) || (!closed && (i === 0 || i === count - 1)) ? [i] : [],
  );
  if (breaks.length === 0) return [border];
  const ends: number[] = closed ? [...breaks, breaks[0]! + count] : breaks;
  return ends.slice(1).map((end: number, k: number): IRecoveryLevelContour => {
    const run: number[] = Array.from(
      { length: end - ends[k]! + 1 },
      (_: unknown, i: number): number => (ends[k]! + i) % count,
    );
    return {
      closed: false,
      points: run.map((i: number) => points[i]!),
      nodes: run.map((i: number): number => nodes[i]!),
      faces,
    };
  });
}
