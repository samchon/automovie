import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../AutoMovieRenderInspectionGeometry";
import type { collectCollisionParts } from "./collectCollisionParts";

/*
 * Read the drawn triangle list of a resident geometry from its current buffers.
 *
 * The reading depends only on the position and index buffers and the draw
 * range, so it is kept per geometry and returned again while the same buffers
 * at the same `version` and the same range are drawn: a check that places a
 * scene at many instants reads each rigid mesh's triangles and closure once,
 * not once per instant. This is Godot's triangle mesh cache
 * (`Mesh::generate_triangle_mesh`, godot `7c97c29`,
 * `scene/resources/mesh.cpp:290-293`, dropped by `clear_cache` on a surface
 * change), with the buffers' version counters standing for the change.
 * Parameter geometry: The drawn geometry.
 * Returns: Its drawn triangles, rest bounds and closure, or null when the
 * buffers or draw range cannot be read. The result is shared and read only.
 */
export function readCollisionTopology(
  geometry: THREE.BufferGeometry,
): readCollisionTopology.ITopology | null {
  const positions:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = geometry.getAttribute("position");
  if (positions === undefined) return null;
  const index: THREE.BufferAttribute | null = geometry.getIndex();
  const key: ITopologyKey = {
    positions,
    positionsVersion: versionOf(positions),
    index,
    indexVersion: index === null ? -1 : index.version,
    start: geometry.drawRange.start,
    count: geometry.drawRange.count,
  };
  const known: ITopologyEntry | undefined = TOPOLOGIES.get(geometry);
  if (
    known !== undefined &&
    known.positions === key.positions &&
    known.positionsVersion === key.positionsVersion &&
    known.index === key.index &&
    known.indexVersion === key.indexVersion &&
    known.start === key.start &&
    known.count === key.count
  )
    return known.topology;
  const topology: readCollisionTopology.ITopology | null = extract(
    positions,
    index,
    geometry,
  );
  TOPOLOGIES.set(geometry, { ...key, topology });
  return topology;
}

/*
 * The buffers, versions and draw range a topology reading was taken from.
 */
interface ITopologyKey {
  readonly positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
  readonly positionsVersion: number;
  readonly index: THREE.BufferAttribute | null;
  readonly indexVersion: number;
  readonly start: number;
  readonly count: number;
}

/*
 * One geometry's last topology reading and what it was read from.
 */
interface ITopologyEntry extends ITopologyKey {
  readonly topology: readCollisionTopology.ITopology | null;
}

/*
 * Each geometry's last topology reading, dropped with the geometry.
 */
const TOPOLOGIES: WeakMap<THREE.BufferGeometry, ITopologyEntry> = new WeakMap();

/*
 * The change counter of a position buffer: its own, or its interleaved
 * buffer's.
 */
function versionOf(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
): number {
  return (attribute as THREE.InterleavedBufferAttribute)
    .isInterleavedBufferAttribute === true
    ? (attribute as THREE.InterleavedBufferAttribute).data.version
    : (attribute as THREE.BufferAttribute).version;
}

/*
 * Drawn triangles, bounds, closure, lazy posing and world boxes shared by every
 * collision source.
 */
export namespace readCollisionTopology {
  /*
   * The drawn triangle list of one geometry in its own space.
   */
  export interface ITopology {
    /*
     * Rest positions of the geometry.
     */
    readonly positions:
      | THREE.BufferAttribute
      | THREE.InterleavedBufferAttribute;

    /*
     * Drawn triangle vertex indices in the geometry's own index space.
     */
    readonly triangles: Uint32Array;

    /*
     * Rest bounds of the drawn vertices.
     */
    readonly bounds: THREE.Box3;

    /*
     * Every drawn edge, merged by rest position, is traversed equally in both
     * directions.
     */
    readonly closed: boolean;
  }

  /*
   * Pose a surface once, on first use, within the shared vertex allowance.
   * Parameter budget: Posed vertices the frame may still spend; charged on first
   * read.
   * Parameter topology: The drawn triangles to pose.
   * Parameter pose: World position of one rest vertex.
   * Parameter error: Pose error of each position in world metres.
   * Parameter labels: Owner label of each vertex, such as its dominant skin joint.
   * Returns: A memoized reader of the posed surface.
   */
  export function lazySurface(
    budget: ILazySurfaceBudget,
    topology: ITopology,
    pose: (vertex: number, target: THREE.Vector3) => THREE.Vector3,
    error: number = 0,
    labels?: (vertex: number) => string | undefined,
  ): AutoMovieRenderInspectionGeometry.IPartSurface["read"] {
    let result: collectCollisionParts.ISurfaceRead | undefined;
    return (): collectCollisionParts.ISurfaceRead => {
      if (result !== undefined) return result;
      const count: number = topology.positions.count;
      if (count > budget.posedVertices)
        return (result = { success: false, type: "budget" });
      budget.posedVertices -= count;
      const surface: AutoMovieRenderInspectionGeometry.ISurface | null =
        poseSurface(topology, pose, error, labels);
      result =
        surface === null
          ? { success: false, type: "incomplete" }
          : { success: true, surface };
      return result;
    };
  }

  /*
   * Enclose an affinely placed local box by its eight transformed corners.
   * Parameter local: A box in the matrix's source space.
   * Parameter matrix: The placement.
   * Returns: The world box.
   */
  export function worldBox(
    local: THREE.Box3,
    matrix: THREE.Matrix4,
  ): IAutoMovieSubjectBox {
    const box: THREE.Box3 = local.clone().applyMatrix4(matrix);
    return {
      min: { x: box.min.x, y: box.min.y, z: box.min.z },
      max: { x: box.max.x, y: box.max.y, z: box.max.z },
    };
  }

  /** The `budget` argument of `lazySurface`. */
  export interface ILazySurfaceBudget {
    posedVertices: number;
  }
}

/*
 * Read the drawn triangles of a resident geometry inside its draw range.
 */
function extract(
  positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  index: THREE.BufferAttribute | null,
  geometry: THREE.BufferGeometry,
): readCollisionTopology.ITopology | null {
  if (positions.itemSize !== 3 || positions.normalized || positions.count <= 0)
    return null;
  const total: number = index?.count ?? positions.count;
  const start: number = Math.max(0, geometry.drawRange.start);
  const end: number = Math.min(total, start + geometry.drawRange.count);
  if (end <= start || (end - start) % 3 !== 0 || start % 3 !== 0) return null;
  const triangles: Uint32Array = new Uint32Array(end - start);
  for (let i: number = start; i < end; ++i)
    triangles[i - start] = index?.getX(i) ?? i;
  const bounds: THREE.Box3 = new THREE.Box3();
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const vertex of triangles) {
    if (vertex >= positions.count) return null;
    bounds.expandByPoint(point.fromBufferAttribute(positions, vertex));
  }
  return {
    positions,
    triangles,
    bounds,
    closed: isClosed(positions, triangles, bounds),
  };
}

/*
 * Merge vertices by rest position and require every nondegenerate edge to be
 * traversed equally often in both directions, as by one or more closed shells.
 * Seam duplicates generated by trigonometry differ by rounding only, so
 * positions merge on a grid far below the surface's size.
 */
function isClosed(
  positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  triangles: Uint32Array,
  bounds: THREE.Box3,
): boolean {
  const size: THREE.Vector3 = bounds.getSize(new THREE.Vector3());
  const cell: number = Math.max(size.x, size.y, size.z, 2 ** -20) * 2 ** -20;
  const ids: Map<string, number> = new Map();
  const merged: number[] = [];
  for (const vertex of triangles) {
    const key: string = `${Math.round(positions.getX(vertex) / cell)},${Math.round(positions.getY(vertex) / cell)},${Math.round(positions.getZ(vertex) / cell)}`;
    let id: number | undefined = ids.get(key);
    if (id === undefined) ids.set(key, (id = ids.size));
    merged.push(id);
  }
  // Each consistently wound closed shell traverses every edge once in each
  // direction, so a union of shells, even shells sharing edges, balances.
  const edges: Map<string, number> = new Map();
  let faces: number = 0;
  for (let i: number = 0; i < merged.length; i += 3) {
    const a: number = merged[i]!;
    const b: number = merged[i + 1]!;
    const c: number = merged[i + 2]!;
    if (a === b || b === c || a === c) continue;
    ++faces;
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const key: string = p < q ? `${p},${q}` : `${q},${p}`;
      edges.set(key, (edges.get(key) ?? 0) + (p < q ? 1 : -1));
    }
  }
  if (faces < 4) return false;
  for (const balance of edges.values()) if (balance !== 0) return false;
  return true;
}

/*
 * Pose every vertex, keep nondegenerate drawn triangles and their vertices.
 */
function poseSurface(
  topology: readCollisionTopology.ITopology,
  pose: (vertex: number, target: THREE.Vector3) => THREE.Vector3,
  error: number,
  labels: ((vertex: number) => string | undefined) | undefined,
): AutoMovieRenderInspectionGeometry.ISurface | null {
  const values: THREE.Vector3[] = Array.from(
    { length: topology.positions.count },
    (_: unknown, i: number): THREE.Vector3 => pose(i, new THREE.Vector3()),
  );
  let scale: number = 1;
  for (const p of values)
    scale = Math.max(scale, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
  const slack: number = error + 32 * 2 ** -23 * scale;
  const triangles: number[] = [];
  const drawn: Set<number> = new Set();
  const ab: THREE.Vector3 = new THREE.Vector3();
  const ac: THREE.Vector3 = new THREE.Vector3();
  const cross: THREE.Vector3 = new THREE.Vector3();
  for (let i: number = 0; i < topology.triangles.length; i += 3) {
    const a: number = topology.triangles[i]!;
    const b: number = topology.triangles[i + 1]!;
    const c: number = topology.triangles[i + 2]!;
    ab.subVectors(values[b]!, values[a]!);
    ac.subVectors(values[c]!, values[a]!);
    if (
      cross.crossVectors(ab, ac).length() <=
      2 * slack * (ab.length() + ac.length() + 2 * slack)
    )
      continue;
    triangles.push(a, b, c);
    drawn.add(a);
    drawn.add(b);
    drawn.add(c);
  }
  const bounds: THREE.Box3 = new THREE.Box3();
  for (const vertex of drawn) bounds.expandByPoint(values[vertex]!);
  return {
    values,
    triangles: Uint32Array.from(triangles),
    drawn: Uint32Array.from(drawn),
    error: slack,
    closed: topology.closed,
    bounds,
    ...(labels === undefined ? {} : { label: labels }),
  };
}
