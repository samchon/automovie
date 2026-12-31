import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshCrossingQuery,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMeshIncidencePreparation } from "../contracts";

import { prepareRecoveryMeshIncidence } from "../chart-topology/prepareRecoveryMeshIncidence";
import type { IMetaballFace } from "./IMetaballFace";
import type { IMetaballSurface } from "./IMetaballSurface";
import { prepareMetaballQueries } from "./prepareMetaballQueries";

/**
 * Read one component as an oriented surface. A closed shell has two opposite
 * half edges at every edge and a single face fan at every vertex; whatever
 * differs is counted in the diagnostics and the rest is used. Only a component
 * without any area, or beyond the range of numbers, gives no surface.
 *
 * Subtract a local origin before computing oriented tetrahedral volumes. A shell
 * whose volume is negative points inward as a whole and is turned.
 */
export function prepareMetaballSurface(
  vertices: AutoMovieVector3Tuple[],
  triangles: AutoMovieVector3Tuple[],
  exactCoordinateAliases: boolean,
  sign: 1 | -1,
  scale: number,
): IMetaballSurface {
  const vertexCount: number = vertices.length;
  const { canon } = prepareRecoveryMeshIncidence(
    { triangles: [], exactCoordinateAliases },
    vertices,
  );
  const kept: AutoMovieVector3Tuple[] = [];
  for (const t of triangles) {
    const a: number | undefined = canon[t[0]];
    const b: number | undefined = canon[t[1]];
    const c: number | undefined = canon[t[2]];
    if (
      a === undefined || b === undefined || c === undefined ||
      a === b || b === c || c === a
    )
      continue;
    kept.push(sign === 1 ? [a, b, c] : [a, c, b]);
  }
  const triCount: number = kept.length;
  const incidence: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
    prepareRecoveryMeshIncidence(
      { triangles: kept, exactCoordinateAliases: false },
      vertices,
    );
  const { faceEdges, vertexFaces, edgeKey } = incidence;
  const points: AutoMovieVector3Tuple[] = new Array<AutoMovieVector3Tuple>(vertexCount);
  const positions: number[] = new Array<number>(3 * vertexCount);
  for (let i: number = 0; i < vertexCount; ++i) {
    const v: AutoMovieVector3Tuple = vertices[i]!;
    const px: number = v[0] * scale;
    const py: number = v[1] * scale;
    const pz: number = v[2] * scale;
    points[i] = [px, py, pz];
    positions[3 * i] = px;
    positions[3 * i + 1] = py;
    positions[3 * i + 2] = pz;
  }
  const origin: AutoMovieVector3Tuple = triCount === 0 ? [0, 0, 0] : points[kept[0]![0]]!;
  const ox: number = origin[0];
  const oy: number = origin[1];
  const oz: number = origin[2];
  const indices: number[] = [];
  const faces: IMetaballFace[] = [];
  const neighbours: number[][] = new Array<number[]>(triCount);
  let area: number = 0;
  let volume6: number = 0;
  const directed: Set<number> = new Set();
  let miswound: number = 0;
  const inv3: number = 1 / 3;
  for (let i: number = 0; i < triCount; ++i) {
    const [id0, id1, id2]: AutoMovieVector3Tuple = kept[i]!;
    const a: AutoMovieVector3Tuple = points[id0]!;
    const b: AutoMovieVector3Tuple = points[id1]!;
    const c: AutoMovieVector3Tuple = points[id2]!;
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
    const cNorm: number = AutoMovieGeometryMath.hypot(crx, cry, crz);
    const weight: number = cNorm / 2;
    // A triangle without area still closes the edges around it.
    if (weight > 0) {
      indices.push(id0, id1, id2);
      faces.push({
        a,
        b,
        c,
        area: weight,
        normal: [crx / cNorm, cry / cNorm, crz / cNorm],
        centroid: [
          (ax + bx + cx) * inv3,
          (ay + by + cy) * inv3,
          (az + bz + cz) * inv3,
        ],
      });
    }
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
    const adjacent: number[] = [];
    for (let j: number = 0; j < 3; ++j) {
      const u: number = j === 0 ? id0 : j === 1 ? id1 : id2;
      const v: number = j === 0 ? id1 : j === 1 ? id2 : id0;
      const link: Set<number> = faceEdges.get(edgeKey(u, v))!;
      const dKey: number = u * vertexCount + v;
      if (link.size === 2 && directed.has(dKey)) ++miswound;
      directed.add(dKey);
      for (const k of link) if (k !== i) adjacent.push(k);
    }
    neighbours[i] = adjacent;
  }
  if (faces.length === 0)
    throw new RangeError("Expected at least one triangle with valid corners and an area.");
  // Detects arithmetic overflow in enclosed volume or surface area.
  if (area === Infinity || Math.abs(volume6) === Infinity)
    throw new RangeError("The surface exceeds the range of numbers.");
  const stamp: Int32Array = new Int32Array(triCount);
  const stack: Int32Array = new Int32Array(triCount);
  let mark: number = 0;
  /** A vertex fan, or all faces when counting shells. */
  function countSubset(set?: ReadonlySet<number>): number {
    mark += 2;
    const present: number = mark - 1;
    const visited: number = mark;
    if (set === undefined) stamp.fill(present);
    else for (const f of set) stamp[f] = present;
    let groups: number = 0;
    for (const first of set ?? kept.keys()) {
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
  const diagnostics: string[] = [];
  function count(reason: string, amount: number): void {
    if (amount > 0) diagnostics.push(`${reason}: ${amount}.`);
  }
  let open: number = 0;
  let crowded: number = 0;
  for (const { size } of faceEdges.values())
    if (size === 1) ++open;
    else if (size > 2) ++crowded;
  let torn: number = 0;
  for (const ring of vertexFaces.values()) if (countSubset(ring) !== 1) ++torn;
  const shells: number = countSubset();
  count(
    "Triangles left out for a missing or repeated corner",
    triangles.length - triCount,
  );
  count("Triangles without an area", triCount - faces.length);
  count("Open edges", open);
  count("Edges shared by more than two triangles", crowded);
  count("Edges with inconsistent winding", miswound);
  count("Vertices with a disconnected fan", torn);
  if (shells !== 1)
    diagnostics.push("Expected one closed shell per ID, found " + shells);
  if (volume6 === 0) diagnostics.push("The surface encloses no volume.");
  if (volume6 < 0) {
    diagnostics.push("The surface pointed inward and was turned.");
    for (const face of faces) {
      const { b, c, normal }: IMetaballFace = face;
      face.b = c;
      face.c = b;
      face.normal = [-normal[0], -normal[1], -normal[2]];
    }
  }
  const mesh: IAutoMovieMesh = {
    positions,
    indices,
    normals: null,
    uvs: null,
    skin: null,
  };
  // The diagnostic states only that a crossing exists.
  const { crossings } = AutoMovieGeometryMeshCrossingQuery.prepareSelf(mesh)(
    mesh.positions, undefined, true,
  );
  if (crossings.length > 0)
    diagnostics.push("Self-crossing surface.");
  return {
    faces,
    area,
    shells,
    diagnostics,
    euler: vertexFaces.size - faceEdges.size + triCount,
    ...prepareMetaballQueries(faces),
  };
}
