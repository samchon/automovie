import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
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
  const vertexCount: number = vertices.length;
  const triCount: number = triangles.length;
  if (triCount === 0)
    throw new RangeError("Expected indexed faces with valid vertex indices.");
  for (let i: number = 0; i < triCount; ++i) {
    const t: Point = triangles[i]!;
    const i0: number = t[0];
    const i1: number = t[1];
    const i2: number = t[2];
    if (
      !Number.isSafeInteger(i0) || i0 < 0 || i0 >= vertexCount ||
      !Number.isSafeInteger(i1) || i1 < 0 || i1 >= vertexCount ||
      !Number.isSafeInteger(i2) || i2 < 0 || i2 >= vertexCount
    )
      throw new RangeError("Expected indexed faces with valid vertex indices.");
  }
  const incidence: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
    prepareRecoveryMeshIncidence(
      { triangles, exactCoordinateAliases },
      vertices,
    );
  const { canon, faceEdges, vertexFaces, edgeKey } = incidence;
  const points: Point[] = new Array<Point>(vertexCount);
  const positions: number[] = new Array<number>(3 * vertexCount);
  for (let i: number = 0; i < vertexCount; ++i) {
    const v: Point = vertices[i]!;
    const px: number = v[0] * scale;
    const py: number = v[1] * scale;
    const pz: number = v[2] * scale;
    points[i] = [px, py, pz];
    positions[3 * i] = px;
    positions[3 * i + 1] = py;
    positions[3 * i + 2] = pz;
  }
  const origin: Point = points[triangles[0]![0]]!;
  const ox: number = origin[0];
  const oy: number = origin[1];
  const oz: number = origin[2];
  const indices: number[] = new Array<number>(3 * triCount);
  const faces: IMetaballFace[] = new Array<IMetaballFace>(triCount);
  const neighbours: number[][] = new Array<number[]>(triCount);
  let area: number = 0;
  let volume6: number = 0;
  let mx: number = 0;
  let my: number = 0;
  let mz: number = 0;
  const directed: Set<number> = new Set();
  const inv3: number = 1 / 3;
  for (let i: number = 0; i < triCount; ++i) {
    const t: Point = triangles[i]!;
    const id0: number = canon[t[0]]!;
    const id1: number = canon[sign === 1 ? t[1] : t[2]]!;
    const id2: number = canon[sign === 1 ? t[2] : t[1]]!;
    indices[3 * i] = id0;
    indices[3 * i + 1] = id1;
    indices[3 * i + 2] = id2;
    const a: Point = points[id0]!;
    const b: Point = points[id1]!;
    const c: Point = points[id2]!;
    const ax: number = a[0];
    const ay: number = a[1];
    const az: number = a[2];
    const bx: number = b[0];
    const by: number = b[1];
    const bz: number = b[2];
    const cx: number = c[0];
    const cy: number = c[1];
    const cz: number = c[2];
    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const acx: number = cx - ax;
    const acy: number = cy - ay;
    const acz: number = cz - az;
    const crx: number = aby * acz - abz * acy;
    const cry: number = abz * acx - abx * acz;
    const crz: number = abx * acy - aby * acx;
    const cNorm: number = Math.hypot(crx, cry, crz);
    const weight: number = cNorm / 2;
    // Detects arithmetic overflow in the triangle cross-product area.
    if (cNorm <= 0 || weight <= 0 || weight === Infinity)
      throw new RangeError("Degenerate triangle " + i);
    const normal: Point = [crx / cNorm, cry / cNorm, crz / cNorm];
    faces[i] = {
      a,
      b,
      c,
      area: weight,
      normal,
      centroid: [(ax + bx + cx) * inv3, (ay + by + cy) * inv3, (az + bz + cz) * inv3],
    };
    area += weight;
    const x0: number = ax - ox;
    const x1: number = ay - oy;
    const x2: number = az - oz;
    const y0: number = bx - ox;
    const y1: number = by - oy;
    const y2: number = bz - oz;
    const z0: number = cx - ox;
    const z1: number = cy - oy;
    const z2: number = cz - oz;
    const mass: number =
      x0 * (y1 * z2 - y2 * z1) +
      x1 * (y2 * z0 - y0 * z2) +
      x2 * (y0 * z1 - y1 * z0);
    volume6 += mass;
    const m4: number = mass / 4;
    mx += (x0 + y0 + z0) * m4;
    my += (x1 + y1 + z1) * m4;
    mz += (x2 + y2 + z2) * m4;
    const adjacent: number[] = [];
    for (let j: number = 0; j < 3; ++j) {
      const u: number = j === 0 ? id0 : j === 1 ? id1 : id2;
      const v: number = j === 0 ? id1 : j === 1 ? id2 : id0;
      const link: Set<number> = faceEdges.get(edgeKey(u, v))!;
      if (link.size !== 2)
        throw new RangeError("Open or non-manifold edge " + edgeKey(u, v));
      const dKey: number = u * vertexCount + v;
      if (directed.has(dKey))
        throw new RangeError("Inconsistent winding at " + u + ":" + v);
      directed.add(dKey);
      for (const k of link) if (k !== i) adjacent.push(k);
    }
    neighbours[i] = adjacent;
  }
  const stamp: Int32Array = new Int32Array(triCount);
  const stack: Int32Array = new Int32Array(triCount);
  let mark: number = 0;
  function countSubset(set: Set<number>): number {
    mark += 2;
    const present: number = mark - 1;
    const visited: number = mark;
    for (const f of set) stamp[f] = present;
    let groups: number = 0;
    for (const first of set) {
      if (stamp[first] !== present) continue;
      ++groups;
      stamp[first] = visited;
      let top: number = 1;
      stack[0] = first;
      while (top > 0) {
        const nbrs: number[] = neighbours[stack[--top]!]!;
        for (let j: number = 0; j < nbrs.length; ++j) {
          const next: number = nbrs[j]!;
          if (stamp[next] === present) {
            stamp[next] = visited;
            stack[top++] = next;
          }
        }
      }
    }
    return groups;
  }
  for (const ring of vertexFaces.values())
    if (countSubset(ring) !== 1) throw new RangeError("Disconnected vertex fan.");
  mark += 2;
  const shellVisited: number = mark;
  let shells: number = 0;
  for (let first: number = 0; first < triCount; ++first) {
    if (stamp[first] === shellVisited) continue;
    ++shells;
    stamp[first] = shellVisited;
    let top: number = 1;
    stack[0] = first;
    while (top > 0) {
      const nbrs: number[] = neighbours[stack[--top]!]!;
      for (let j: number = 0; j < nbrs.length; ++j) {
        const next: number = nbrs[j]!;
        if (stamp[next] !== shellVisited) {
          stamp[next] = shellVisited;
          stack[top++] = next;
        }
      }
    }
  }
  const diagnostics: string[] = [];
  if (shells !== 1)
    diagnostics.push("Expected one closed shell per ID, found " + shells);
  // Detects arithmetic overflow in enclosed volume or surface area.
  if (volume6 <= 0 || volume6 === Infinity || area === Infinity)
    diagnostics.push("Invalid volume or inward orientation.");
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
  const invVol: number = 1 / (volume6 || 1);
  return {
    faces,
    area,
    shells,
    diagnostics,
    euler: vertexFaces.size - faceEdges.size + faces.length,
    center: [ox + mx * invVol, oy + my * invVol, oz + mz * invVol],
    ...prepareMetaballQueries(faces),
  };
}
