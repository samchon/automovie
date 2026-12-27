import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryIndexedMesh } from "../contracts";

import { recoveryNorm } from "../least-squares/recoveryNorm";
import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { walkRecoveryComponents } from "../mesh-topology/walkRecoveryComponents";

/**
 * The width of the widest flat piece among faces of one plane.
 *
 * Twice the area over the length of the border is the width of a strip and the
 * radius of a disk.
 */
export function measureRecoveryFlatSteps(
  skin: IAutoMovieRecoveryIndexedMesh,
  faces: readonly number[],
): number {
  const edges: Map<number, number[]> = new Map();
  function keys(face: number): number[] {
    const t: number[] = skin.triangles[face]!.map(
      (i: number): number => skin.canon[i]!,
    );
    return [0, 1, 2].map((k: number): number =>
      keyRecoveryMeshEdge(t[k]!, t[(k + 1) % 3]!),
    );
  }
  for (const face of faces)
    for (const edge of keys(face)) {
      const list: number[] | undefined = edges.get(edge);
      if (list === undefined) edges.set(edge, [face]);
      else list.push(face);
    }
  let widest: number = 0;
  for (const piece of walkRecoveryComponents(faces, (face: number): number[] =>
    keys(face).flatMap((edge: number): number[] => edges.get(edge)!),
  )) {
    let area: number = 0,
      border: number = 0;
    for (const face of piece) {
      const p: AutoMovieVector3Tuple[] = skin.triangles[face]!.map(
        (i: number): AutoMovieVector3Tuple => skin.vertices[i]!,
      );
      area += recoveryNorm(AutoMovieGeometrySolidVector.cross(
        AutoMovieGeometrySolidVector.sub(p[1]!, p[0]!),
        AutoMovieGeometrySolidVector.sub(p[2]!, p[0]!),
      )) / 2;
      for (const [k, edge] of keys(face).entries())
        if (edges.get(edge)!.length === 1)
          border +=
            recoveryNorm(AutoMovieGeometrySolidVector.sub(p[(k + 1) % 3]!, p[k]!));
    }
    if (border > 0) widest = Math.max(widest, (2 * area) / border);
  }
  return widest;
}
