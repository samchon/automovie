import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingForm } from "./ICrossingForm";
import type { ICrossingShape } from "./ICrossingShape";
import { measureCrossingExtent } from "./measureCrossingExtent";
import { prepareCrossingForm } from "./prepareCrossingForm";

/** Take triangles. Their form waits until something comes near a surface of this shape. */
export function prepareCrossingShape(
  stated: AutoMoviePhysicsSurfaceCrossing.IShapeProps,
): ICrossingShape {
  const { positions, indices }: AutoMoviePhysicsSurfaceCrossing.IShapeProps = stated;
  if (positions.length % 3 !== 0 || indices.length % 3 !== 0)
    throw new RangeError("Crossing surfaces require complete position and index triples.");
  const vertices: number = positions.length / 3;
  const usedVertices: Uint32Array | null = indexUsedVertices(vertices, indices);
  let form: ICrossingForm | undefined;
  return {
    vertices,
    stated,
    extent: measureCrossingExtent(positions, usedVertices),
    usedVertices,
    form: (): ICrossingForm => (form ??= prepareCrossingForm(positions, indices, usedVertices)),
  };
}

/** Collect distinct referenced vertex indices, or `null` when every vertex is used. */
function indexUsedVertices(
  vertices: number,
  indices: ArrayLike<number>,
): Uint32Array | null {
  if (indices.length === 0) return new Uint32Array(0);
  const count: number = Math.floor(vertices);
  const seen: Uint8Array = new Uint8Array(count);
  let unique: number = 0;
  for (let i: number = 0; i < indices.length; ++i) {
    const vertex: number = indices[i]!;
    if (!Number.isInteger(vertex) || vertex < 0 || vertex >= count)
      throw new RangeError(`Crossing surface index ${vertex} at ${i} names no vertex.`);
    if (seen[vertex] !== 0) continue;
    seen[vertex] = 1;
    ++unique;
  }
  if (unique === count) return null;
  const used: Uint32Array = new Uint32Array(unique);
  let at: number = 0;
  for (let v: number = 0; v < count; ++v)
    if (seen[v] !== 0) used[at++] = v;
  return used;
}
