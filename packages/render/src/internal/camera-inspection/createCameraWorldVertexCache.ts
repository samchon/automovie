import type { ICameraWorldVertexCache } from "./ICameraWorldVertexCache";

/** Make room for the world place of every vertex, none of them read yet. */
export function createCameraWorldVertexCache(
  vertexCount: number,
): ICameraWorldVertexCache {
  return {
    coords: new Float64Array(vertexCount * 3),
    seen: new Uint8Array(vertexCount),
  };
}
