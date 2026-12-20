import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMeshDefect } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Measure one geometry's defects on its stored positions, naming the mesh's
 * path when the engine refuses the buffers.
 */
export function measureGeometryDefects(
  geometry: THREE.BufferGeometry,
  path: string,
  sliver: number | null,
): IAutoMovieMeshDefect[] {
  // Read through the attribute so interleaved and normalized buffers give metres.
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const positions: Float32Array = new Float32Array(position.count * 3);
  for (let i: number = 0; i < position.count; i++) {
    positions[i * 3] = position.getX(i);
    positions[i * 3 + 1] = position.getY(i);
    positions[i * 3 + 2] = position.getZ(i);
  }
  try {
    return AutoMovieGeometryMeshInspectionOperations.measureMeshDefects(
      { positions, indices: geometry.getIndex()?.array ?? null },
      sliver === null ? {} : { sliver },
    );
  } catch (error) {
    throw new Error(
      `Mesh "${path}" cannot be measured for defects: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}
