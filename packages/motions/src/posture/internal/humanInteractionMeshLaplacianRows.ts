import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanInteractionMesh, IAutoMovieVector3 } from "@automovie/interface";
import type { HumanInteractionMeshLaplacianRow } from "./HumanInteractionMeshLaplacianRow";

/*
 * Build the deformation rows on the reference geometry.
 * Parameter reference: The reference points, metres.
 * Parameter neighbours: The Delaunay neighbours of each point.
 * Parameter bones: The edges whose lengths the adaptation constrains.
 * Returns: One Laplacian row per point; an isolated point has an empty row.
 */
export function humanInteractionMeshLaplacianRows(
  reference: readonly IAutoMovieVector3[],
  neighbours: readonly (readonly number[])[],
  bones: readonly IAutoMovieMotionHumanInteractionMesh.IBone[],
): HumanInteractionMeshLaplacianRow[] {
  function edge(a: number, b: number): string {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }
  const omitted: string[] = Array.from(bones.map((bone: IAutoMovieMotionHumanInteractionMesh.IBone): string =>
      edge(bone.from, bone.to),
    )).filter(
(item: string, index: number, list: readonly string[]): boolean => list.indexOf(item) === index,
);
  return neighbours.map((around: readonly number[], i: number): HumanInteractionMeshLaplacianRow => {
    const kept: number[] = around.filter(
      (j: number): boolean => !omitted.includes(edge(i, j)),
    );
    if (kept.length === 0) return [];
    const distances: number[] = kept.map((j: number): number =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(reference[i]!, reference[j]!),
      ),
    );
    const closest: number = Math.min(...distances);
    const weights: number[] = distances.map((distance: number): number =>
      closest === 0 ? (distance === 0 ? 1 : 0) : closest / distance,
    );
    const sum: number = weights.reduce(
      (total: number, weight: number): number => total + weight,
      0,
    );
    return [
      { point: i, value: 1 },
      ...kept.map(
        (j: number, k: number): IRowsResult => ({
          point: j,
          value: -weights[k]! / sum,
        }),
      ),
    ];
  });
}

type IRowsResult = { point: number; value: number };
