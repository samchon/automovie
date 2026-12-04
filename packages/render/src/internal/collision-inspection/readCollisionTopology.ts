import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieSpatialQueryEntry,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { collectCollisionParts } from "./collectCollisionParts";
import { prepareCollisionWindingRay } from "./prepareCollisionWindingRay";

/*
 * Read the drawn triangles, local bounds and closure of the current geometry.
 * A producer binding reuses the latest reading until its buffers, versions
 * or draw range change.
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
  const interleaved: THREE.InterleavedBufferAttribute | undefined =
    AutoMovieRenderThreeKind.isInterleavedBufferAttribute(positions)
      ? positions
      : undefined;
  const input: ITopologyInput = {
    positions,
    positionArray: positions.array,
    positionsVersion:
      interleaved?.data.version ?? (positions as THREE.BufferAttribute).version,
    positionStride: interleaved?.data.stride,
    positionOffset: interleaved?.offset,
    positionCount: positions.count,
    positionItemSize: positions.itemSize,
    positionNormalized: positions.normalized,
    index,
    indexArray: index?.array,
    indexVersion: index?.version,
    indexCount: index?.count,
    indexItemSize: index?.itemSize,
    indexNormalized: index?.normalized,
    start: geometry.drawRange.start,
    count: geometry.drawRange.count,
  };
  const bound: IBoundGeometry = geometry;
  const read: IReadTopology | undefined = bound[TOPOLOGY];
  return read === undefined ? extract(input) : read(input);
}

/*
 * The buffers, versions and draw range a topology reading was taken from.
 */
interface ITopologyInput {
  readonly positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
  readonly positionArray: ArrayLike<number>;
  readonly positionsVersion: number;
  readonly positionStride: number | undefined;
  readonly positionOffset: number | undefined;
  readonly positionCount: number;
  readonly positionItemSize: number;
  readonly positionNormalized: boolean;
  readonly index: THREE.BufferAttribute | null;
  readonly indexArray: ArrayLike<number> | undefined;
  readonly indexVersion: number | undefined;
  readonly indexCount: number | undefined;
  readonly indexItemSize: number | undefined;
  readonly indexNormalized: boolean | undefined;
  readonly start: number;
  readonly count: number;
}

/*
 * A bound geometry's latest topology reading and its source revision.
 */
interface IPreparedTopology {
  readonly input: ITopologyInput;
  readonly topology: readCollisionTopology.ITopology | null;
}

const TOPOLOGY: unique symbol = Symbol("automovieCollisionTopology");
const POSED_EDGES: unique symbol = Symbol("automovieCollisionPosedEdges");
const POSED_TRIANGLES: unique symbol = Symbol(
  "automovieCollisionPosedTriangles",
);
const POSED_WINDING: unique symbol = Symbol("automovieCollisionPosedWinding");

type IReadTopology = (
  input: ITopologyInput,
) => readCollisionTopology.ITopology | null;

type IDrawnEdges = readonly (readonly [number, number])[];

interface IPosedSurface extends AutoMovieRenderInspectionGeometry.ISurface {
  readonly [POSED_EDGES]?: () => IDrawnEdges;
  readonly [POSED_TRIANGLES]?: () => ITriangleHierarchy;
  readonly [POSED_WINDING]?: () => ReturnType<typeof prepareCollisionWindingRay>;
}

type ITriangleHierarchy =
  IAutoMovieMeshQueryHierarchy<IAutoMovieSpatialQueryEntry>;

interface IBoundGeometry extends THREE.BufferGeometry {
  readonly [TOPOLOGY]?: IReadTopology;
}

/*
 * Drawn triangles, bounds, closure, lazy posing and world boxes shared by every
 * collision source.
 */
export namespace readCollisionTopology {
  /* Attach a stock geometry's reader without extracting triangles until used. */
  export function bindGeometry(geometry: IBoundGeometry): void {
    if (geometry[TOPOLOGY] !== undefined || !Object.isExtensible(geometry))
      return;
    let current: IPreparedTopology | undefined;
    const read: IReadTopology = (input: ITopologyInput): ITopology | null => {
      const before: ITopologyInput | undefined = current?.input;
      if (
        before === undefined ||
        before.positions !== input.positions ||
        before.positionArray !== input.positionArray ||
        before.positionsVersion !== input.positionsVersion ||
        before.positionStride !== input.positionStride ||
        before.positionOffset !== input.positionOffset ||
        before.positionCount !== input.positionCount ||
        before.positionItemSize !== input.positionItemSize ||
        before.positionNormalized !== input.positionNormalized ||
        before.index !== input.index ||
        before.indexArray !== input.indexArray ||
        before.indexVersion !== input.indexVersion ||
        before.indexCount !== input.indexCount ||
        before.indexItemSize !== input.indexItemSize ||
        before.indexNormalized !== input.indexNormalized ||
        before.start !== input.start ||
        before.count !== input.count
      )
        current = { input, topology: extract(input) };
      return current!.topology;
    };
    Object.defineProperty(geometry, TOPOLOGY, { value: read });
  }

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
   * Parameter budget: Posed vertices available on first read.
   * Parameter topology: The drawn triangles to pose.
   * Parameter pose: World position of one rest vertex.
   * Parameter error: Pose error in world metres, read after vertex admission.
   * Parameter labels: Owner label of each vertex, such as its dominant skin joint.
   * Parameter admitted: An exact bound already charged this posed buffer.
   * Returns: A memoized reader of the posed surface.
   */
  export function lazySurface(
    budget: ILazySurfaceBudget,
    topology: ITopology,
    pose: (vertex: number, target: THREE.Vector3) => THREE.Vector3,
    error: number | (() => number) = 0,
    labels?: (vertex: number) => string | undefined,
    admitted: boolean = false,
  ): AutoMovieRenderInspectionGeometry.IPartSurface["read"] {
    return lazyPreparedSurface(
      budget,
      topology,
      () => ({ pose, error: typeof error === "number" ? error : error() }),
      labels,
      admitted,
    );
  }

  /* Prepare the live vertex reader and its error only after admission. */
  export function lazyPreparedSurface(
    budget: ILazySurfaceBudget,
    topology: ITopology,
    prepare: () => IPreparedSurfaceRead,
    labels: ((vertex: number) => string | undefined) | undefined,
    admitted: boolean,
  ): AutoMovieRenderInspectionGeometry.IPartSurface["read"] {
    let result: collectCollisionParts.ISurfaceRead | undefined;
    return (): collectCollisionParts.ISurfaceRead => {
      if (result !== undefined) return result;
      if (!admitted && !admitVertices(budget, topology.positions.count))
        return (result = { success: false, type: "budget" });
      const { pose, error }: IPreparedSurfaceRead = prepare();
      const surface: IPosedSurface = poseSurface(topology, pose, error, labels);
      return (result = { success: true, surface });
    };
  }

  /* Read the first-seen edges of the nondegenerate posed triangles. */
  export function drawnEdges(surface: IPosedSurface): IDrawnEdges {
    return surface[POSED_EDGES]?.() ?? buildDrawnEdges(surface.triangles);
  }

  /**
   * Read the integer winding of a certified posed cycle.
   *
   * @param surface The admitted world surface.
   * @param point The search point in world metres.
   * @returns The degree, or undefined for an unprepared or ambiguous query.
   */
  export function rayWinding(
    surface: IPosedSurface,
    point: THREE.Vector3,
  ): number | undefined {
    return surface[POSED_WINDING]?.()?.(point);
  }

  /** Borrow the drawn triangles whose boxes overlap a padded segment box. */
  export function crossingTriangles(
    surface: IPosedSurface,
    start: THREE.Vector3,
    end: THREE.Vector3,
    padding: number,
  ): readonly IAutoMovieSpatialQueryEntry[] {
    const bounds: IAutoMovieSpatialQueryEntry = queryEntry(
      0,
      [
        Math.min(start.x, end.x) - padding,
        Math.min(start.y, end.y) - padding,
        Math.min(start.z, end.z) - padding,
      ],
      [
        Math.max(start.x, end.x) + padding,
        Math.max(start.y, end.y) + padding,
        Math.max(start.z, end.z) + padding,
      ],
    );
    // One cell retains the submitted triangle order after box screening.
    return AutoMovieEngineGeometry.collectSpatialQueryCandidates(
      surface[POSED_TRIANGLES]?.() ?? buildTriangleHierarchy(surface),
      bounds,
      Infinity,
      "overlap",
    );
  }

  /* Charge a complete posed buffer before reading any of its vertices. */
  export function admitVertices(
    budget: ILazySurfaceBudget,
    count: number,
  ): boolean {
    if (count > budget.posedVertices) return false;
    budget.posedVertices -= count;
    return true;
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

interface IPreparedSurfaceRead {
  pose(vertex: number, target: THREE.Vector3): THREE.Vector3;
  error: number;
}

/*
 * Read the drawn triangles of a resident geometry inside its draw range.
 */
function extract(input: ITopologyInput): readCollisionTopology.ITopology | null {
  const { positions, index }: ITopologyInput = input;
  if (positions.itemSize !== 3 || positions.normalized || positions.count <= 0)
    return null;
  const total: number = index?.count ?? positions.count;
  const start: number = Math.max(0, input.start);
  const end: number = Math.min(total, start + input.count);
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
): IPosedSurface {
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
  const posedTriangles: Uint32Array = Uint32Array.from(triangles);
  const positioned = { values, triangles: posedTriangles };
  let edges: IDrawnEdges | undefined;
  let hierarchy: ITriangleHierarchy | undefined;
  let winding: ReturnType<typeof prepareCollisionWindingRay> | null;
  const readTriangles = (): ITriangleHierarchy =>
    (hierarchy ??= buildTriangleHierarchy(positioned));
  return {
    ...positioned,
    drawn: Uint32Array.from(drawn),
    error: slack,
    closed: topology.closed,
    bounds,
    [POSED_EDGES]: (): IDrawnEdges =>
      (edges ??= buildDrawnEdges(posedTriangles)),
    [POSED_TRIANGLES]: readTriangles,
    [POSED_WINDING]: () => {
      // A vertex may settle the pair before its first edge. Borrow the index
      // only after a crossing query has already paid to prepare it.
      if (hierarchy === undefined) return undefined;
      if (winding === undefined)
        winding = prepareCollisionWindingRay(positioned, hierarchy) ?? null;
      return winding ?? undefined;
    },
    ...(labels === undefined ? {} : { label: labels }),
  };
}

function buildTriangleHierarchy(
  surface: Pick<IPosedSurface, "values" | "triangles">,
): ITriangleHierarchy {
  const entries: IAutoMovieSpatialQueryEntry[] = Array.from(
    { length: surface.triangles.length / 3 },
    (_: unknown, ordinal: number): IAutoMovieSpatialQueryEntry =>
      triangleEntry(surface, ordinal),
  );
  return AutoMovieEngineGeometry.buildMeshQueryHierarchy(entries);
}

function triangleEntry(
  { values, triangles }: Pick<IPosedSurface, "values" | "triangles">,
  ordinal: number,
): IAutoMovieSpatialQueryEntry {
  const i: number = ordinal * 3;
  const a: THREE.Vector3 = values[triangles[i]!]!;
  const b: THREE.Vector3 = values[triangles[i + 1]!]!;
  const c: THREE.Vector3 = values[triangles[i + 2]!]!;
  return queryEntry(
    ordinal,
    [Math.min(a.x, b.x, c.x), Math.min(a.y, b.y, c.y), Math.min(a.z, b.z, c.z)],
    [Math.max(a.x, b.x, c.x), Math.max(a.y, b.y, c.y), Math.max(a.z, b.z, c.z)],
  );
}

/** Prepare the partition centre from the actual enclosing coordinates. */
function queryEntry(
  ordinal: number,
  low: number[],
  high: number[],
): IAutoMovieSpatialQueryEntry {
  return {
    ordinal,
    low,
    high,
    centre: low.map(
      (value: number, axis: number): number => value / 2 + high[axis]! / 2,
    ),
  };
}

/* Keep the submitted orientation and order of each edge's first appearance. */
function buildDrawnEdges(triangles: Uint32Array): IDrawnEdges {
  const seen: Set<string> = new Set();
  const edges: [number, number][] = [];
  for (let i: number = 0; i < triangles.length; i += 3)
    for (const [p, q] of [
      [triangles[i]!, triangles[i + 1]!],
      [triangles[i + 1]!, triangles[i + 2]!],
      [triangles[i + 2]!, triangles[i]!],
    ] as const) {
      const key: string = p < q ? `${p},${q}` : `${q},${p}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push([p, q]);
    }
  return edges;
}
