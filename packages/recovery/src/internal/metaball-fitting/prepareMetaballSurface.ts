import {
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieRecoveryMeshIncidencePreparation,
  AutoMovieVector3Tuple as Point,
} from "@automovie/interface";

import { prepareRecoveryMeshIncidence } from "../chart-topology/prepareRecoveryMeshIncidence";
import type { IMetaballFace } from "./IMetaballFace";
import type { IMetaballSurface } from "./IMetaballSurface";
import { prepareMetaballQueries } from "./prepareMetaballQueries";

/**
 * Require two opposite half edges and a single face fan at every vertex.
 * Subtract a local origin before computing oriented tetrahedral volumes.
 */
export function prepareMetaballSurface(
  vertices: Point[],
  triangles: Point[],
  exactCoordinateAliases: boolean,
  sign: 1 | -1,
  scale: number,
): IMetaballSurface {
  if (!triangles.length ||
      triangles.some((t: Point): boolean => t.some((i: number): boolean =>
        !Number.isSafeInteger(i) || i < 0 || i >= vertices.length)))
    throw new RangeError("Expected indexed faces with valid vertex indices.");
  const incidence: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
    prepareRecoveryMeshIncidence(
      { triangles, exactCoordinateAliases },
      vertices,
    );
  const { canon, faceEdges, vertexFaces, edgeKey } = incidence;
  const points: Point[] = vertices.map((p) => V.scale(p, scale));
  const origin: Point = points[triangles[0]![0]]!;
  const indices: number[] = [];
  const faces: IMetaballFace[] = [];
  const neighbours: number[][] = [];
  let area: number = 0;
  let volume6: number = 0;
  let moment: Point = [0, 0, 0];
  const directed: Set<string> = new Set();
  for (const [i, t] of triangles.entries()) {
    const ids: Point = [
      canon[t[0]]!,
      canon[t[sign === 1 ? 1 : 2]]!,
      canon[t[sign === 1 ? 2 : 1]]!,
    ];
    indices.push(...ids);
    const a: Point = points[ids[0]]!;
    const b: Point = points[ids[1]]!;
    const c: Point = points[ids[2]]!;
    const cross: Point = V.cross(V.sub(b, a), V.sub(c, a));
    const normal: Point | null = V.unit(cross);
    const weight: number = V.norm(cross) / 2;
    // Detects arithmetic overflow in the triangle cross-product area.
    if (!normal || weight <= 0 || weight === Infinity)
      throw new RangeError("Degenerate triangle " + i);
    faces.push({
      a,
      b,
      c,
      area: weight,
      normal,
      centroid: V.scale(V.sum(a, b, c), 1 / 3),
    });
    area += weight;
    const x: Point = V.sub(a, origin);
    const y: Point = V.sub(b, origin);
    const z: Point = V.sub(c, origin);
    const mass: number = V.dot(x, V.cross(y, z));
    volume6 += mass;
    moment = V.add(moment, V.scale(V.sum(x, y, z), mass / 4));
    const adjacent: number[] = [];
    for (let j: number = 0; j < 3; ++j) {
      const u: number = ids[j]!;
      const v: number = ids[(j + 1) % 3]!;
      const link: Set<number> = faceEdges.get(edgeKey(u, v))!;
      if (link.size !== 2)
        throw new RangeError("Open or non-manifold edge " + edgeKey(u, v));
      const key: string = u + ":" + v;
      if (directed.has(key))
        throw new RangeError("Inconsistent winding at " + key);
      directed.add(key);
      for (const k of link) if (k !== i) adjacent.push(k);
    }
    neighbours.push(adjacent);
  }
  function count(set: Set<number>): number {
    const unseen: Set<number> = new Set(set);
    let groups: number = 0;
    for (const first of unseen) {
      ++groups;
      unseen.delete(first);
      const stack: number[] = [first];
      while (stack.length)
        for (const next of neighbours[stack.pop()!]!)
          if (unseen.delete(next)) stack.push(next);
    }
    return groups;
  }
  for (const ring of vertexFaces.values())
    if (count(ring) !== 1) throw new RangeError("Disconnected vertex fan.");
  const shells: number = count(new Set(faces.keys()));
  const diagnostics: string[] = [];
  if (shells !== 1)
    diagnostics.push("Expected one closed shell per ID, found " + shells);
  // Detects arithmetic overflow in enclosed volume or surface area.
  if (volume6 <= 0 || volume6 === Infinity || area === Infinity)
    diagnostics.push("Invalid volume or inward orientation.");
  const positions: number[] = new Array<number>(3 * points.length);
  for (let i: number = 0; i < points.length; ++i) {
    const p: Point = points[i]!;
    positions[3 * i] = p[0];
    positions[3 * i + 1] = p[1];
    positions[3 * i + 2] = p[2];
  }
  const mesh: IAutoMovieMesh = {
    positions,
    indices,
    normals: null,
    uvs: null,
    skin: null,
  };
  if (
    AutoMovieGeometryMeshCrossingQuery.prepareSelf(mesh)(mesh.positions).crossings.length
  )
    diagnostics.push("Self-crossing surface.");
  return {
    faces,
    area,
    shells,
    diagnostics,
    euler: vertexFaces.size - faceEdges.size + faces.length,
    center: V.add(origin, V.scale(moment, 1 / (volume6 || 1))),
    ...prepareMetaballQueries(faces),
  };
}
