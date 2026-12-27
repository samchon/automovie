import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Take consecutive triangles of a mesh as a mesh of their own.
 *
 * Its points keep their positions and normals exactly, so it still fits the
 * rest without a seam.
 *
 * @param mesh The mesh, with positions, normals and indices.
 * @param firstTriangle The first triangle to take.
 * @param triangleCount How many.
 */
export function sliceRecoveryMesh(
  mesh: { positions: ArrayLike<number>; normals: ArrayLike<number>; indices: ArrayLike<number> },
  firstTriangle: number,
  triangleCount: number,
): IAutoMovieMesh {
  const kept: Map<number, number> = new Map();
  const positions: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  for (
    let i: number = 3 *
    firstTriangle;
    i < 3 * (firstTriangle +
    triangleCount);
    i++
  ) {
    const point: number = mesh.indices[i]!;
    let next: number | undefined = kept.get(point);
    if (next === undefined) {
      next = positions.length / 3;
      kept.set(point, next);
      for (let axis: number = 0; axis < 3; axis++) {
        positions.push(mesh.positions[3 * point + axis]!);
        normals.push(mesh.normals[3 * point + axis]!);
      }
    }
    indices.push(next);
  }
  return { positions, indices, normals, uvs: null, skin: null };
}
