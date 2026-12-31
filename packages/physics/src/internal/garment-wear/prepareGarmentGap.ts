import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryMeshSeparationOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
} from "@automovie/interface";

import { prepareGarmentDistance } from "./prepareGarmentDistance";

const {
  createPointMeshGapProbe,
  locateMeshGap,
  locatePointMeshGap,
  prepareMeshGapSurface,
} = AutoMovieGeometryMeshSeparationOperations;

/** Share by which a rim may lie farther than the nearest place and still be that place. */
const ROUNDING: number = 1e-9;

/**
 * Prepare the measurement of how cloths lie on one surface beneath them.
 *
 * Surfaces that do not cross have their least distance. For surfaces that cross,
 * the result is negative as deep as either reaches through the other. An edge
 * that pierces the other surface has one end beyond it, and so has every vertex
 * joined to that end by edges that pierce nothing. Each counts by its distance to
 * the other surface. A vertex whose nearest place there lies on an open rim is
 * past that surface, and the search ends at it. A cloth that lies wholly inside a
 * body crosses nothing and is as deep as its deepest vertex.
 *
 * Each supplied thickness subtracts half its local value from the signed
 * gap. With no thickness either side, the gap is between middle surfaces.
 */
export const prepareGarmentGap: IAutoMovieGarmentSolver["prepareGap"] = (
  { inner, solid },
) => {
  const beneath = meshOf(inner);
  const below = radii({
    ...beneath,
    indices: beneath.indices!,
    thickness: inner.thickness,
  });
  const query: AutoMovieGeometryMeshCrossingQuery = AutoMovieGeometryMeshCrossingQuery.prepare(
    beneath,
  );
  const buildSurface = (
    mesh: IAutoMovieMesh,
  ): ReturnType<typeof prepareMeshGapSurface> =>
    prepareMeshGapSurface(mesh, "A garment's surface");
  const pointProbe: AutoMovieGeometryMeshSeparationOperations.IPointMeshGapProbe =
    createPointMeshGapProbe();
  let surface: ReturnType<typeof prepareMeshGapSurface> | undefined;
  let borderSurface: ReturnType<typeof prepareMeshGapSurface> | null | undefined;
  let nearest: ReturnType<typeof prepareGarmentDistance> | undefined;
  let topology: ITopology | undefined;
  const fixed: IConnectivity = {};
  let recent: {
    readonly count: number;
    readonly indices: NonNullable<IAutoMovieMesh["indices"]>;
    readonly value: IConnectivity;
  } | undefined;
  const readTopology = (): ITopology => (topology ??= inspectTopology(beneath));
  const readBeneathSurface = (): ReturnType<typeof prepareMeshGapSurface> =>
    (surface ??= buildSurface(beneath));
  const readBeneathBorder = (): ReturnType<typeof prepareMeshGapSurface> | null => {
    if (borderSurface !== undefined) return borderSurface;
    const rim: IAutoMovieMesh = readTopology().rim;
    borderSurface = rim.indices!.length ? buildSurface(rim) : null;
    return borderSurface;
  };
  /** Only vertices inside the surface bounds can belong to buried components. */
  function buriedVertices(
    cloth: IAutoMovieMesh,
    crossings: readonly IAutoMovieMeshCrossing[],
    connectivity: () => IConnectivity,
    hasCoplanar: boolean,
  ): number[] {
    if (!solid) return [];
    const { positions } = cloth;
    const { low, high } = readBeneathSurface().root;
    const outside = (at: number): boolean =>
      positions[at]! < low[0]! || positions[at]! > high[0]! ||
      positions[at + 1]! < low[1]! || positions[at + 1]! > high[1]! ||
      positions[at + 2]! < low[2]! || positions[at + 2]! > high[2]!;
    let first = 0;
    while (first < positions.length && outside(first)) first += 3;
    if (first >= positions.length || !readTopology().closed) return [];
    const stored = connectivity();
    stored.components ??= componentsOf(cloth);
    const groups = stored.components;
    const components = crossings.length ? uncrossedComponents(cloth, crossings, groups) : groups;
    if (!components.length) return [];
    const buried: number[] = [];
    for (const component of components) {
      if (!hasCoplanar) {
        // An uncrossed component with no coplanar touch is disjoint from the
        // closed surface, so all its vertices lie on the same side.
        let anyOutside: boolean = false;
        for (let i: number = 0; i < component.length; ++i) {
          const at: number = 3 * component[i]!;
          if (at < first || outside(at)) {
            anyOutside = true;
            break;
          }
        }
        if (anyOutside) continue;
        nearest ??= prepareGarmentDistance(
          { positions: beneath.positions, indices: beneath.indices!, incidence: beneath.incidence },
          false,
        );
        for (let i: number = 0; i < component.length; ++i) {
          const vertex: number = component[i]!;
          const at: number = 3 * vertex;
          const gap: number = nearest([positions[at]!, positions[at + 1]!, positions[at + 2]!]).gap;
          if (gap < 0) {
            buried.push(vertex);
            break;
          }
          if (gap > 0) break;
        }
        continue;
      }
      nearest ??= prepareGarmentDistance(
        { positions: beneath.positions, indices: beneath.indices!, incidence: beneath.incidence },
        false,
      );
      for (const vertex of component) {
        const at: number = 3 * vertex;
        if (at < first || outside(at)) continue;
        if (
          nearest([positions[at]!, positions[at + 1]!, positions[at + 2]!]).gap <
          0
        ) {
          buried.push(vertex);
          break;
        }
      }
    }
    return buried;
  }
  return (outer) => {
    const cloth = meshOf(outer);
    const indices = cloth.indices!;
    const above = radii({ positions: cloth.positions, indices, thickness: outer.thickness });
    let active: IConnectivity | undefined;
    const connectivity = (): IConnectivity => {
      if (active) return active;
      // Only retain the last ordered index snapshot. A caller can edit a
      // typed array in place, so identity does not establish equivalence.
      const count = cloth.positions.length;
      if (!recent || recent.count !== count || recent.indices.length !== indices.length ||
        !indices.every((value, i) => value === recent!.indices[i]))
        recent = { count, indices, value: {} };
      active = recent.value;
      return active;
    };
    let contact: number = 0;
    let touched: readonly number[] = [];
    const allCrossings: readonly IAutoMovieMeshCrossing[] = query.measure(cloth, {
      allPairs: true,
      acceptTransversePoint: (point, face, other): boolean => {
        const sum: number = above.at(face) + below.at(other);
        if (sum >= contact) {
          contact = sum;
          touched = [...point];
        }
        return true;
      },
    });
    let hasCoplanar: boolean = false;
    const crossings: IAutoMovieMeshCrossing[] = [];
    for (let i: number = 0; i < allCrossings.length; ++i) {
      const entry: IAutoMovieMeshCrossing = allCrossings[i]!;
      if (entry.coplanar) hasCoplanar = true;
      else crossings.push(entry);
    }
    // Only differing margins can change the closest pair. With a constant
    // offset retain the original traversal, including its order on ties.
    let upper: ReturnType<typeof prepareMeshGapSurface> | undefined;
    const varying: boolean = !!(above.faces || below.faces);
    const constant: number = (above.faces ? 0 : above.base) +
      (below.faces ? 0 : below.base);
    const nearestPair = () => {
      upper ??= buildSurface(cloth);
      const raw = locateMeshGap(
        upper,
        readBeneathSurface(),
        varying ? { first: above.faces, second: below.faces } : undefined,
      );
      return {
        distance: raw.distance - constant,
        at: { x: raw.first[0]!, y: raw.first[1]!, z: raw.first[2]! },
      };
    };
    // A disconnected piece can be closer after accounting for thickness.
    const signed = (depth: number, at: readonly number[]) => {
      if (varying && depth < above.maximum + below.maximum) {
        const other = nearestPair();
        if (other.distance < -depth) return other;
      }
      return {
        distance: depth > 0 ? -depth : 0,
        at: { x: at[0]!, y: at[1]!, z: at[2]! },
      };
    };
    if (!crossings.length) {
      const buried = buriedVertices(cloth, crossings, connectivity, hasCoplanar);
      if (buried.length === 0) return nearestPair();
      let depth: number = 0;
      let at: readonly number[] = touched;
      reach(
        cloth,
        connectivity,
        { ends: buried, edges: new Set() },
        beneath,
        (distance, point) => {
          if (distance <= depth) return;
          depth = distance;
          at = point;
        },
        buildSurface,
        pointProbe,
        above,
        below,
        readBeneathSurface(),
        readBeneathBorder(),
      );
      return signed(depth, at);
    }

    let depth: number = contact;
    let at: readonly number[] = touched;
    const under = pierce(
      cloth,
      beneath,
      crossings.map(({ triangle, other }) => [triangle, other]),
      -1,
    );
    const buried = buriedVertices(cloth, crossings, connectivity, hasCoplanar);
    reach(
      cloth,
      connectivity,
      buried.length > 0
        ? { ends: [...under.ends, ...buried], edges: under.edges }
        : under,
      beneath,
      (distance, point) => {
        if (distance <= depth) return;
        depth = distance;
        at = point;
      },
      buildSurface,
      pointProbe,
      above,
      below,
      readBeneathSurface(),
      readBeneathBorder(),
    );
    const over = pierce(
      beneath,
      cloth,
      crossings.map(({ triangle, other }) => [other, triangle]),
      1,
    );
    if (over.ends.size) upper ??= buildSurface(cloth);
    reach(
      beneath,
      () => fixed,
      over,
      cloth,
      (distance, _, nearest) => {
        if (distance <= depth) return;
        depth = distance;
        at = nearest;
      },
      buildSurface,
      pointProbe,
      below,
      above,
      upper,
      undefined,
      connectivity,
    );
    return signed(depth, at);
  };
};

/** Snapshot the material in the original triangle order. A vertex belongs to
 * every incident triangle, so its thickest side gives the least gap there. */
function radii(
  { thickness, positions, indices }: IAutoMovieGarmentSolver.ISurface,
) {
  const base: number = (thickness?.base ?? 0) / 2;
  const faces = thickness?.faces
    ? Float64Array.from(thickness.faces, (t) => t / 2)
    : undefined;
  let maximum: number = faces ? 0 : base;
  let vertices: Float64Array | undefined;
  if (faces) for (const radius of faces) maximum = Math.max(maximum, radius);
  return {
    base,
    faces,
    maximum,
    at: (face: number): number => faces?.[face] ?? base,
    vertex: (i: number): number => {
      if (!faces) return base;
      if (!vertices) {
        vertices = new Float64Array(positions.length / 3);
        for (let k: number = 0; k < indices.length; ++k) {
          const v: number = indices[k]!;
          vertices[v] = Math.max(vertices[v]!, faces[Math.floor(k / 3)]!);
        }
      }
      return vertices[i]!;
    },
  };
}

type SurfaceMesh = IAutoMovieMesh & Pick<IAutoMovieGarmentSolver.ISurface, "incidence">;

function meshOf(
  { positions, indices, incidence }: IAutoMovieGarmentSolver.ISurface,
): SurfaceMesh {
  return {
    incidence,
    positions: Array.from(positions),
    indices: Array.from(indices),
    normals: null,
    uvs: null,
    skin: null,
  };
}

/** Edges of one surface that pierce the other, and the ends of them that lie on one side of it. */
interface IPiercing {
  readonly ends: Iterable<number>;
  readonly edges: ReadonlySet<number>;
}

const keyOf = (a: number, b: number, stride: number): number =>
  a < b ? a * stride + b : b * stride + a;

/** Find the edges of the first surface's faces that pierce the paired faces of the second. */
function pierce(
  mesh: IAutoMovieMesh,
  other: IAutoMovieMesh,
  pairs: readonly (readonly [number, number])[],
  side: 1 | -1,
): IPiercing & { readonly ends: ReadonlySet<number> } {
  const stride: number = Math.floor(mesh.positions.length / 3) + 1;
  const ends: Set<number> = new Set();
  const edges: Set<number> = new Set();
  for (const [face, facing] of pairs) {
    const [a, b, c] = [0, 1, 2].map((k) =>
      pointOf(other, other.indices![3 * facing + k]!),
    ) as [
      number[], number[], number[],
    ];
    for (let k: number = 0; k < 3; ++k) {
      const from: number = mesh.indices![3 * face + k]!;
      const to: number = mesh.indices![3 * face + ((k + 1) % 3)]!;
      const [p, q] = [pointOf(mesh, from), pointOf(mesh, to)];
      const [low, high] = [volume(a, b, c, p), volume(a, b, c, q)];
      if (low === 0 || high === 0 || (low < 0) === (high < 0)) continue;
      const turns: number[] = [
        volume(p, q, a, b),
        volume(p, q, b, c),
        volume(p, q, c, a),
      ];
      if (
        !turns.every((turn) => turn >= 0) &&
        !turns.every((turn) => turn <= 0)
      )
        continue;
      edges.add(keyOf(from, to, stride));
      ends.add(low * side > 0 ? from : to);
    }
  }
  return { ends, edges };
}

/** Only index-derived data may survive the positions of a surface. */
interface IConnectivity {
  components?: readonly (readonly number[])[];
  joined?: Map<number, number[]>;
  rim?: NonNullable<IAutoMovieMesh["indices"]>;
}

function neighbours(indices: NonNullable<IAutoMovieMesh["indices"]>): Map<number, number[]> {
  const joined: Map<number, number[]> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const face: number = i - (i % 3);
    const from: number = indices[i]!;
    const row: number[] = joined.get(from) ?? [];
    joined.set(from, row);
    row.push(indices[face + ((i + 1) % 3)]!, indices[face + ((i + 2) % 3)]!);
  }
  return joined;
}

/** Visit every vertex beyond the other surface with its distance and the nearest place there. */
function reach(
  { positions, indices }: IAutoMovieMesh,
  connectivity: () => IConnectivity,
  { ends, edges }: IPiercing,
  other: SurfaceMesh,
  visit: (
    distance: number,
    point: readonly number[],
    nearest: readonly number[],
  ) => void,
  buildSurface: (
    mesh: IAutoMovieMesh,
  ) => ReturnType<typeof prepareMeshGapSurface>,
  pointProbe: AutoMovieGeometryMeshSeparationOperations.IPointMeshGapProbe,
  own: ReturnType<typeof radii>,
  facing: ReturnType<typeof radii>,
  knownSurface?: ReturnType<typeof prepareMeshGapSurface>,
  knownBorder?: ReturnType<typeof prepareMeshGapSurface> | null,
  otherConnectivity?: () => IConnectivity,
): void {
  const seen: Set<number> = new Set(ends);
  if (!seen.size) return;
  const cached = connectivity();
  cached.joined ??= neighbours(indices!);
  const joined = cached.joined;
  const surface = knownSurface ?? buildSurface(other);
  let border: ReturnType<typeof prepareMeshGapSurface> | null;
  if (knownBorder !== undefined) {
    border = knownBorder;
  } else {
    // Exact-coordinate welds can open or close a rim when just one
    // position moves. Only explicit index incidence fixes its edges.
    const known = other.incidence === "indices" ? otherConnectivity?.() : undefined;
    const rim = known
      ? { ...other, indices: known.rim ??= inspectTopology(other).rim.indices! }
      : inspectTopology(other).rim;
    border = rim.indices!.length ? buildSurface(rim) : null;
  }
  const stride: number = Math.floor(positions.length / 3) + 1;
  for (const vertex of seen) {
    const point: [number, number, number] = [
      positions[3 * vertex]!,
      positions[3 * vertex + 1]!,
      positions[3 * vertex + 2]!,
    ];
    const { distance, second } = locatePointMeshGap(point, surface, pointProbe);
    const radius: number = facing.faces
      ? facing.at(pointProbe.best.second!.ordinal)
      : facing.base;
    if (
      border &&
      locatePointMeshGap(point, border, pointProbe).distance <= distance * (1 +
      ROUNDING)
    )
      continue;
    visit(distance + (own.vertex(vertex) + radius), point, second);
    for (const next of joined.get(vertex)!)
      if (!edges.has(keyOf(vertex, next, stride))) seen.add(next);
  }
}

interface ITopology {
  readonly closed: boolean;
  readonly rim: IAutoMovieMesh;
}

/**
 * Inspect physical edge incidence, orientation balance, normal
 * non-cancellation and signed enclosed volume to identify boundary rims and
 * verify whether a surface genuinely encloses a solid 3D volume.
 */
function inspectTopology(mesh: SurfaceMesh): ITopology {
  const { positions } = mesh;
  const indices = mesh.indices!;
  const vertCount: number = Math.floor(positions.length / 3);
  const weld = mesh.incidence === "indices"
    ? undefined
    : new Int32Array(vertCount);
  const byCoord: Map<string, number> = new Map();
  let unique: number = weld ? 0 : vertCount;
  if (weld) for (let v: number = 0; v < vertCount; ++v) {
    const at: number = 3 * v;
    const x: number = positions[at]!;
    const y: number = positions[at + 1]!;
    const z: number = positions[at + 2]!;
    const key: string = `${x === 0 ? 0 : x},${y === 0 ? 0 : y},${z === 0 ? 0 : z}`;
    const known: number | undefined = byCoord.get(key);
    if (known !== undefined) {
      weld[v] = known;
    } else {
      weld[v] = unique;
      byCoord.set(key, unique++);
    }
  }
  interface IEdge {
    deg: number;
    bal: number;
    from: number;
    to: number;
    nx: number;
    ny: number;
    nz: number;
  }
  const edges: Map<number, IEdge> = new Map();
  const edgeStride: number = unique + 1;
  const compParent: Int32Array = new Int32Array(unique);
  for (let i: number = 0; i < unique; ++i) compParent[i] = i;
  const findComp = (x: number): number => {
    let r: number = x;
    let p: number = compParent[r]!;
    while (p !== r) {
      r = p;
      p = compParent[r]!;
    }
    let c: number = x;
    let cp: number = compParent[c]!;
    while (cp !== r) {
      compParent[c] = r;
      c = cp;
      cp = compParent[c]!;
    }
    return r;
  };
  const uniteComp = (u: number, v: number): void => {
    const ru: number = findComp(u);
    const rv: number = findComp(v);
    if (ru !== rv) compParent[rv] = ru;
  };
  const validTris: number[] = [];
  let positiveArea: number = 0;
  for (let t: number = 0; t + 2 < indices.length; t += 3) {
    const r0: number = indices[t]!;
    const r1: number = indices[t + 1]!;
    const r2: number = indices[t + 2]!;
    const a: number = weld ? weld[r0]! : r0;
    const b: number = weld ? weld[r1]! : r1;
    const c: number = weld ? weld[r2]! : r2;
    if (a === b || b === c || c === a) continue;
    validTris.push(t);
    uniteComp(a, b);
    uniteComp(b, c);
    const ax: number = positions[3 * r0]!;
    const ay: number = positions[3 * r0 + 1]!;
    const az: number = positions[3 * r0 + 2]!;
    const bx: number = positions[3 * r1]!;
    const by: number = positions[3 * r1 + 1]!;
    const bz: number = positions[3 * r1 + 2]!;
    const cx: number = positions[3 * r2]!;
    const cy: number = positions[3 * r2 + 1]!;
    const cz: number = positions[3 * r2 + 2]!;
    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const acx: number = cx - ax;
    const acy: number = cy - ay;
    const acz: number = cz - az;
    const nx: number = aby * acz - abz * acy;
    const ny: number = abz * acx - abx * acz;
    const nz: number = abx * acy - aby * acx;
    const nLen: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
    const invN: number = nLen > 0 ? 1 / nLen : 0;
    if (nLen > 0) ++positiveArea;
    const unx: number = nx * invN;
    const uny: number = ny * invN;
    const unz: number = nz * invN;
    const triEdges: readonly (readonly [number, number, number, number])[] = [
      [a, b, r0, r1],
      [b, c, r1, r2],
      [c, a, r2, r0],
    ];
    for (const [u, v, rawU, rawV] of triEdges) {
      const key: number = keyOf(u, v, edgeStride);
      const dir: number = u < v ? 1 : -1;
      const entry: IEdge | undefined = edges.get(key);
      if (entry === undefined) {
        edges.set(key, {
          deg: 1,
          bal: dir,
          from: rawU,
          to: rawV,
          nx: unx,
          ny: uny,
          nz: unz,
        });
      } else {
        ++entry.deg;
        entry.bal += dir;
        entry.nx += unx;
        entry.ny += uny;
        entry.nz += unz;
      }
    }
  }
  const rimIndices: number[] = [];
  let manifoldClosed: boolean = positiveArea > 0 && edges.size > 0;
  for (const edge of edges.values()) {
    if (edge.deg === 1) rimIndices.push(edge.from, edge.to, edge.to);
    if (
      edge.deg !== 2 ||
      edge.bal !== 0 ||
      AutoMovieGeometryMath.hypot(edge.nx, edge.ny, edge.nz) <= 1e-12
    )
      manifoldClosed = false;
  }
  let closed: boolean = manifoldClosed;
  if (closed) {
    interface ICompVol {
      readonly ox: number;
      readonly oy: number;
      readonly oz: number;
      extent: number;
      signedVol6: number;
    }
    const compVols: Map<number, ICompVol> = new Map();
    for (let i: number = 0; i < validTris.length; ++i) {
      const t: number = validTris[i]!;
      const r0: number = indices[t]!;
      const r1: number = indices[t + 1]!;
      const r2: number = indices[t + 2]!;
      const root: number = findComp(weld ? weld[r0]! : r0);
      const ax: number = positions[3 * r0]!;
      const ay: number = positions[3 * r0 + 1]!;
      const az: number = positions[3 * r0 + 2]!;
      const bx: number = positions[3 * r1]!;
      const by: number = positions[3 * r1 + 1]!;
      const bz: number = positions[3 * r1 + 2]!;
      const cx: number = positions[3 * r2]!;
      const cy: number = positions[3 * r2 + 1]!;
      const cz: number = positions[3 * r2 + 2]!;
      let comp: ICompVol | undefined = compVols.get(root);
      if (comp === undefined) {
        comp = { ox: ax, oy: ay, oz: az, extent: 0, signedVol6: 0 };
        compVols.set(root, comp);
      }
      const px: number = ax - comp.ox;
      const py: number = ay - comp.oy;
      const pz: number = az - comp.oz;
      const qx: number = bx - comp.ox;
      const qy: number = by - comp.oy;
      const qz: number = bz - comp.oz;
      const rx: number = cx - comp.ox;
      const ry: number = cy - comp.oy;
      const rz: number = cz - comp.oz;
      comp.extent = Math.max(
        comp.extent,
        Math.abs(px), Math.abs(py), Math.abs(pz),
        Math.abs(qx), Math.abs(qy), Math.abs(qz),
        Math.abs(rx), Math.abs(ry), Math.abs(rz),
      );
      comp.signedVol6 +=
        px * (qy * rz - qz * ry) +
        py * (qz * rx - qx * rz) +
        pz * (qx * ry - qy * rx);
    }
    closed = compVols.size > 0;
    for (const comp of compVols.values()) {
      const minVol: number = 1e-12 * comp.extent * comp.extent * comp.extent;
      if (Math.abs(comp.signedVol6) > minVol) continue;
      closed = false;
      break;
    }
  }
  return {
    closed,
    rim: { ...mesh, indices: rimIndices },
  };
}

/** Connected vertex components of a surface's indexed triangles. */
function componentsOf(mesh: IAutoMovieMesh): readonly (readonly number[])[] {
  const indices = mesh.indices!;
  const vertCount: number = Math.floor(mesh.positions.length / 3);
  const parent: Int32Array = new Int32Array(vertCount).fill(-1);
  const find = (x: number): number => {
    let root: number = x;
    let p: number = parent[root]!;
    while (p !== root) {
      root = p;
      p = parent[root]!;
    }
    let cur: number = x;
    let cp: number = parent[cur]!;
    while (cp !== root) {
      parent[cur] = root;
      cur = cp;
      cp = parent[cur]!;
    }
    return root;
  };
  const unite = (a: number, b: number): void => {
    const ra: number = find(a);
    const rb: number = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let t: number = 0; t + 2 < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    if (parent[a] === -1) parent[a] = a;
    if (parent[b] === -1) parent[b] = b;
    if (parent[c] === -1) parent[c] = c;
    unite(a, b);
    unite(b, c);
  }
  const groups: Map<number, number[]> = new Map();
  for (let v: number = 0; v < vertCount; ++v) {
    if (parent[v] === -1) continue;
    const root: number = find(v);
    let list: number[] | undefined = groups.get(root);
    if (list === undefined) {
      list = [];
      groups.set(root, list);
    }
    list.push(v);
  }
  return [...groups.values()];
}

/** Connected components of `cloth` that contain no crossing triangle. */
function uncrossedComponents(
  cloth: IAutoMovieMesh,
  crossings: readonly IAutoMovieMeshCrossing[],
  components: readonly (readonly number[])[],
): readonly (readonly number[])[] {
  if (components.length <= 1) return [];
  const crossedVerts: Set<number> = new Set();
  const indices = cloth.indices!;
  for (const { triangle } of crossings) {
    const base: number = 3 * triangle;
    crossedVerts.add(indices[base]!);
    crossedVerts.add(indices[base + 1]!);
    crossedVerts.add(indices[base + 2]!);
  }
  return components.filter(
    (component) => !component.some((vertex) => crossedVerts.has(vertex)),
  );
}

function pointOf({ positions }: IAutoMovieMesh, vertex: number): number[] {
  return Array.from(positions.slice(3 * vertex, 3 * vertex + 3));
}

/** Six times the volume of a tetrahedron, positive where `d` lies on the outer side of `a b c`. */
function volume(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
): number {
  return -AutoMovieGeometryBinary64Operations.orient3d(
    a[0]!,
    a[1]!,
    a[2]!,
    b[0]!,
    b[1]!,
    b[2]!,
    c[0]!,
    c[1]!,
    c[2]!,
    d[0]!,
    d[1]!,
    d[2]!,
  );
}
