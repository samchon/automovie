import {
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryMeshSeparationOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
} from "@automovie/interface";

import { prepareGarmentDistance } from "./prepareGarmentDistance";

const { locateMeshGap, prepareMeshGapSurface } = AutoMovieGeometryMeshSeparationOperations;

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
 * Both surfaces are read at their middle, without thickness.
 */
export const prepareGarmentGap: IAutoMovieGarmentSolver["prepareGap"] = (
  { inner, solid },
) => {
  const beneath: IAutoMovieMesh = meshOf(inner);
  const query: AutoMovieGeometryMeshCrossingQuery = AutoMovieGeometryMeshCrossingQuery.prepare(
    beneath,
  );
  let surface: ReturnType<typeof surfaceOf> | undefined;
  let nearest: ReturnType<typeof prepareGarmentDistance> | undefined;
  let enclosed: boolean | undefined;
  /** Whether some vertex of a cloth lies in the body. */
  function reachesInto({ positions }: IAutoMovieMesh): boolean {
    if (
      !(enclosed ??=
        hasNonDegenerateFace(beneath) &&
        rimOf(beneath).indices!.length === 0)
    )
      return false;
    nearest ??= prepareGarmentDistance(inner, false);
    for (let i: number = 0; i < positions.length; i += 3)
      if (nearest([positions[i]!, positions[i + 1]!, positions[i + 2]!]).gap < 0) return true;
    return false;
  }
  return (outer) => {
    const cloth: IAutoMovieMesh = meshOf(outer);
    let touched: readonly number[] = [];
    const crossings: readonly IAutoMovieMeshCrossing[] = query
      .measure(cloth, {
        allPairs: true,
        acceptTransversePoint: (point): boolean => {
          touched = [...point];
          return true;
        },
      })
      .filter(({ coplanar }) => !coplanar);
    if (
      !crossings.length &&
      !(solid && reachesInto(cloth))
    ) {
      const { distance, first } = locateMeshGap(
        surfaceOf(cloth),
        surface ??= surfaceOf(beneath),
      );
      return { distance, at: { x: first[0]!, y: first[1]!, z: first[2]! } };
    }

    let depth: number = 0;
    let at: readonly number[] = touched;
    const under = pierce(
      cloth,
      beneath,
      crossings.map(({ triangle, other }) => [triangle, other]),
      -1,
    );
    reach(
      cloth,
      crossings.length ? under : { ends: cloth.indices!, edges: new Set() },
      beneath,
      (distance, point) => {
        if (distance <= depth) return;
        depth = distance;
        at = point;
      },
    );
    const over = pierce(
      beneath,
      cloth,
      crossings.map(({ triangle, other }) => [other, triangle]),
      1,
    );
    reach(beneath, over, cloth, (distance, _, nearest) => {
      if (distance <= depth) return;
      depth = distance;
      at = nearest;
    });
    return {
      distance: depth > 0 ? -depth : 0,
      at: { x: at[0]!, y: at[1]!, z: at[2]! },
    };
  };
};

function meshOf(
  { positions, indices }: IAutoMovieGarmentSolver.ISurface,
): IAutoMovieMesh {
  return {
    positions: Array.from(positions),
    indices: Array.from(indices),
    normals: null,
    uvs: null,
    skin: null,
  };
}

function surfaceOf(
  mesh: IAutoMovieMesh,
): ReturnType<typeof prepareMeshGapSurface> {
  return prepareMeshGapSurface(mesh, "A garment's surface");
}

/** Edges of one surface that pierce the other, and the ends of them that lie on one side of it. */
interface IPiercing {
  readonly ends: Iterable<number>;
  readonly edges: ReadonlySet<string>;
}

const keyOf = (a: number, b: number): string => (a < b
  ? `${a} ${b}`
  : `${b} ${a}`);

/** Find the edges of the first surface's faces that pierce the paired faces of the second. */
function pierce(
  mesh: IAutoMovieMesh,
  other: IAutoMovieMesh,
  pairs: readonly (readonly [number, number])[],
  side: 1 | -1,
): IPiercing {
  const ends: Set<number> = new Set();
  const edges: Set<string> = new Set();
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
      if (low * high >= 0) continue;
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
      edges.add(keyOf(from, to));
      ends.add(low * side > 0 ? from : to);
    }
  }
  return { ends, edges };
}

/** Visit every vertex beyond the other surface with its distance and the nearest place there. */
function reach(
  { positions, indices }: IAutoMovieMesh,
  { ends, edges }: IPiercing,
  other: IAutoMovieMesh,
  visit: (
    distance: number,
    point: readonly number[],
    nearest: readonly number[],
  ) => void,
): void {
  const seen: Set<number> = new Set(ends);
  if (!seen.size) return;
  const joined: Map<number, number[]> = new Map();
  for (let i: number = 0; i < indices!.length; ++i) {
    const face: number = i - (i % 3);
    const from: number = indices![i]!;
    const row: number[] = joined.get(from) ?? [];
    joined.set(from, row);
    row.push(indices![face + ((i + 1) % 3)]!, indices![face + ((i + 2) % 3)]!);
  }
  const surface = surfaceOf(other);
  const rim: IAutoMovieMesh = rimOf(other);
  const border = rim.indices!.length ? surfaceOf(rim) : null;
  for (const vertex of seen) {
    const point: number[] = Array.from(
      positions.slice(3 * vertex, 3 * vertex + 3),
    );
    const spot = surfaceOf({
      positions: [...point, ...point, ...point],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    });
    const { distance, second } = locateMeshGap(spot, surface);
    if (
      border &&
      locateMeshGap(spot, border).distance <= distance * (1 +
      ROUNDING)
    )
      continue;
    visit(distance, point, second);
    for (const next of joined.get(vertex)!)
      if (!edges.has(keyOf(vertex, next))) seen.add(next);
  }
}

/** The edges that only one face has, each as a face without area. */
function rimOf(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const single: Map<string, readonly [number, number]> = new Map();
  const indices = mesh.indices!;
  for (let t: number = 0; t + 2 < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    if (a === b || b === c || c === a) continue;
    for (const [from, to] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const key: string = keyOf(from, to);
      if (!single.delete(key)) single.set(key, [from, to]);
    }
  }
  return {
    ...mesh,
    indices: [...single.values()].flatMap(([a, b]) => [a, b, b]),
  };
}

/** Whether a surface has at least one triangle with three distinct vertices. */
function hasNonDegenerateFace(mesh: IAutoMovieMesh): boolean {
  const indices = mesh.indices!;
  for (let t: number = 0; t + 2 < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    if (a !== b && b !== c && c !== a) return true;
  }
  return false;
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
  const [ux, uy, uz] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
  const [vx, vy, vz] = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
  const [wx, wy, wz] = [d[0]! - a[0]!, d[1]! - a[1]!, d[2]! - a[2]!];
  return (uy * vz -
    uz * vy) * wx +
    (uz * vx -
    ux * vz) * wy +
    (ux * vy -
    uy * vx) * wz;
}
