import type { ICorrectedRestSurface } from "./ICorrectedRestSurface";

/**
 * Prepare the rest surface that a skin's corrective network displaces.
 *
 * NVIDIA SOMA-X (01ab5b5, Apache-2.0), `soma/body/soma.py`, `SOMALayer.pose`,
 * adds the network's displacements to the rest shape before it blends the
 * joints. The draw shades the moved shape by the law it shades every rest
 * shape with, Three r187 `BufferGeometry.computeVertexNormals`: each face adds
 * its cross product to its three corners, whose sums are then normalized. Only
 * the faces around a moved vertex are added again.
 *
 * @param moved The vertices the network can move, increasing.
 * @param indices The mesh's triangles, or null for consecutive vertices.
 * @param vertexCount The mesh's vertices.
 * @returns A binder of one instance's buffers to the shared topology.
 */
export function prepareCorrectedRestSurface(
  moved: ArrayLike<number>,
  indices: ArrayLike<number> | null,
  vertexCount: number,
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
  for (let i: number = 0; i < moved.length; ++i) state[moved[i]!] = 1;
  // A face with a moved corner turns, so all three of its corners shade anew.
  for (let t: number = 0; t < corners.length; t += 3) {
    const a: number = corners[t]!;
    const b: number = corners[t + 1]!;
    const c: number = corners[t + 2]!;
    if (state[a] !== 1 && state[b] !== 1 && state[c] !== 1) continue;
    if (state[a] === 0) state[a] = 2;
    if (state[b] === 0) state[b] = 2;
    if (state[c] === 0) state[c] = 2;
  }
  let activeCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (state[v] !== 0) ++activeCount;
  const vertices: Int32Array = new Int32Array(activeCount);
  for (let v: number = 0, at: number = 0; v < vertexCount; ++v)
    if (state[v] !== 0) vertices[at++] = v;
  let faces: number = 0;
  for (let t: number = 0; t < corners.length; t += 3)
    if (touches(t)) faces += 3;
  const triangles: Int32Array = new Int32Array(faces);
  for (let t: number = 0, at: number = 0; t < corners.length; t += 3) {
    if (!touches(t)) continue;
    for (let k: number = 0; k < 3; ++k) triangles[at++] = 3 * corners[t + k]!;
  }
  return bind;

  /** Whether a face adds to the normal of a vertex that shades anew. */
  function touches(t: number): boolean {
    return (
      state[corners[t]!] !== 0 ||
      state[corners[t + 1]!] !== 0 ||
      state[corners[t + 2]!] !== 0
    );
  }

  function bind(
    restPositions: ArrayLike<number>,
    restNormals: ArrayLike<number>,
  ): ICorrectedRestSurface {
    let rest: ArrayLike<number> = restPositions;
    let restShading: ArrayLike<number> = restNormals;
    const positions: Float64Array = Float64Array.from(restPositions);
    const normals: Float64Array = Float64Array.from(restNormals);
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

    function move(offsets: Float64Array | null): void {
      for (let i: number = 0; i < moved.length; ++i) {
        const at: number = 3 * moved[i]!;
        for (let k: number = at; k < at + 3; ++k)
          positions[k] = rest[k]! + (offsets?.[k] ?? 0);
      }
      if (offsets === null) {
        for (let i: number = 0; i < vertices.length; ++i) {
          const at: number = 3 * vertices[i]!;
          for (let k: number = at; k < at + 3; ++k) normals[k] = restShading[k]!;
        }
        return;
      }
      for (let i: number = 0; i < vertices.length; ++i) {
        const at: number = 3 * vertices[i]!;
        normals[at] = 0;
        normals[at + 1] = 0;
        normals[at + 2] = 0;
      }
      // Faces reach one ring past `vertices`. Those corners keep their own.
      for (let t: number = 0; t < triangles.length; t += 3) {
        const a: number = triangles[t]!;
        const b: number = triangles[t + 1]!;
        const c: number = triangles[t + 2]!;
        const ax: number = positions[a]!;
        const ay: number = positions[a + 1]!;
        const az: number = positions[a + 2]!;
        const bx: number = positions[b]! - ax;
        const by: number = positions[b + 1]! - ay;
        const bz: number = positions[b + 2]! - az;
        const cx: number = positions[c]! - ax;
        const cy: number = positions[c + 1]! - ay;
        const cz: number = positions[c + 2]! - az;
        const x: number = by * cz - bz * cy;
        const y: number = bz * cx - bx * cz;
        const z: number = bx * cy - by * cx;
        for (let k: number = t; k < t + 3; ++k) {
          const at: number = triangles[k]!;
          if (state[at / 3] === 0) continue;
          normals[at] = normals[at]! + x;
          normals[at + 1] = normals[at + 1]! + y;
          normals[at + 2] = normals[at + 2]! + z;
        }
      }
      for (let i: number = 0; i < vertices.length; ++i) {
        const at: number = 3 * vertices[i]!;
        const x: number = normals[at]!;
        const y: number = normals[at + 1]!;
        const z: number = normals[at + 2]!;
        const length: number = Math.sqrt(x * x + y * y + z * z);
        for (let k: number = at; k < at + 3; ++k)
          normals[k] = length > 0 ? normals[k]! / length : restShading[k]!;
      }
    }
  }
}
