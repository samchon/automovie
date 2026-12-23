import type { ICorrectedRestSurface } from "./ICorrectedRestSurface";

/**
 * Prepare the rest surface that a skin's corrective network displaces.
 *
 * NVIDIA SOMA-X (01ab5b5, Apache-2.0), `soma/body/soma.py`, `SOMALayer.pose`,
 * adds the network's displacements to the rest shape before it blends the
 * joints. The shader turns the normals with the joints, so the caller supplies
 * rest normals that arrive as those of the posed surface
 * (`AutoMovieGeometrySkinning.prepareSkinNormals`).
 *
 * @param moved The vertices the network can move, increasing.
 * @param indices The mesh's triangles, or null for consecutive vertices.
 * @param vertexCount The mesh's vertices.
 * @param smooth The first vertex of each vertex's smooth point
 *   (`AutoMovieGeometrySkinning.resolveSmoothVertices`).
 * @returns A binder of one instance's buffers to the shared topology.
 */
export function prepareCorrectedRestSurface(
  moved: ArrayLike<number>,
  indices: ArrayLike<number> | null,
  vertexCount: number,
  smooth: Int32Array,
): (
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
) => ICorrectedRestSurface {
  let corners: ArrayLike<number>;
  if (indices !== null) {
    corners = indices;
  } else {
    const sequential: Int32Array = new Int32Array(vertexCount);
    for (let i: number = 0; i < vertexCount; ++i) sequential[i] = i;
    corners = sequential;
  }
  const state: Uint8Array = new Uint8Array(vertexCount);
  for (let i: number = 0; i < moved.length; ++i) state[smooth[moved[i]!]!] = 1;
  // A face with a moved corner turns, so all three of its corners shade anew,
  // with every copy of them that a texture seam made.
  for (let t: number = 0; t < corners.length; t += 3) {
    const a: number = smooth[corners[t]!]!;
    const b: number = smooth[corners[t + 1]!]!;
    const c: number = smooth[corners[t + 2]!]!;
    if (state[a] !== 1 && state[b] !== 1 && state[c] !== 1) continue;
    if (state[a] === 0) state[a] = 2;
    if (state[b] === 0) state[b] = 2;
    if (state[c] === 0) state[c] = 2;
  }
  let activeCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (state[smooth[v]!] !== 0) ++activeCount;
  const vertices: Int32Array = new Int32Array(activeCount);
  for (let v: number = 0, at: number = 0; v < vertexCount; ++v)
    if (state[smooth[v]!] !== 0) vertices[at++] = v;
  return bind;

  function bind(
    restPositions: ArrayLike<number>,
    restNormals: ArrayLike<number>,
  ): ICorrectedRestSurface {
    let rest: ArrayLike<number> = restPositions;
    let restShading: ArrayLike<number> = restNormals;
    const positions: Float64Array = new Float64Array(restPositions);
    const normals: Float64Array = new Float64Array(restNormals);
    return { vertices, positions, normals, reset, move };

    function reset(
      nextPositions: ArrayLike<number>,
      nextNormals: ArrayLike<number>,
    ): void {
      rest = nextPositions;
      restShading = nextNormals;
      positions.set(nextPositions);
      normals.set(nextNormals);
    }

    function move(
      offsets: Float64Array | null,
      shade: (normals: Float64Array) => void,
    ): void {
      for (let i: number = 0; i < moved.length; ++i) {
        const at: number = 3 * moved[i]!;
        for (let k: number = at; k < at + 3; ++k)
          positions[k] = rest[k]! + (offsets?.[k] ?? 0);
      }
      for (let i: number = 0; i < vertices.length; ++i) {
        const at: number = 3 * vertices[i]!;
        for (let k: number = at; k < at + 3; ++k) normals[k] = restShading[k]!;
      }
      if (offsets !== null) shade(normals);
    }
  }
}
