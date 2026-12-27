import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryFeatureChartCuts } from "../contracts";

import { walkRecoveryComponents } from "../mesh-topology/walkRecoveryComponents";

/**
 * Create stable incident-fan labeling for declared feature edges.
 */
export function labelRecoveryFeatureChartFans(
  faceWords: (
    triangles: readonly (readonly [number, number, number])[],
    keys: readonly string[],
  ) => string[],
  lex: (a: string, b: string) => number,
): (
  topology: Topology,
  keys: readonly string[],
  triangles: readonly (readonly [number, number, number])[],
  cuts: ReadonlyMap<number, Feature>,
) => Map<number, string>[] {
  function fanLabels(
    topology: Topology,
    keys: readonly string[],
    triangles: readonly (readonly [number, number, number])[],
    cuts: ReadonlyMap<number, Feature>,
  ): Map<number, string>[] {
    const words: string[] = faceWords(triangles, keys),
      labels: Map<number, string>[] = Array.from(
        keys,
        (): Map<number, string> => new Map(),
      );
    for (let vertex: number = 0; vertex < keys.length; vertex++) {
      const adjacent: Map<number, number[]> = new Map(
        topology.incident[vertex]!.map((face: number): [number, number[]] => [
          face,
          [],
        ]),
      );
      for (const key of topology.vertexEdges[vertex]!) {
        const rows: Row[] = topology.edges.get(key)!;
        if (rows.length === 2 && !cuts.has(key)) {
          adjacent.get(rows[0]!.face)!.push(rows[1]!.face);
          adjacent.get(rows[1]!.face)!.push(rows[0]!.face);
        }
      }
      const ordered: number[] = [...topology.incident[vertex]!].sort(
        (a: number, b: number): number => lex(words[a]!, words[b]!),
      );
      for (const fan of walkRecoveryComponents(
        ordered,
        (face: number): number[] => adjacent.get(face)!,
      ))
        for (const face of fan) labels[vertex]!.set(face, words[fan[0]!]!);
    }
    return labels;
  }

  return fanLabels;
}
type Row = { a: number; b: number; face: number };
type Topology = {
  edges: Map<number, Row[]>;
  vertexEdges: number[][];
  incident: number[][];
  components: number[][];
  faceComponent: Int32Array;
  cycles: number[][];
  areas: number[];
  normals: Readonly<AutoMovieVector3Tuple>[];
};
type Feature = IAutoMovieRecoveryFeatureChartCuts.IInput["featureEdges"][number];
