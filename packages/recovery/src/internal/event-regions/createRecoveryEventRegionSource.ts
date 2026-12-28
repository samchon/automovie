import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieBinary64Dyadic,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryEventRegion,
  IAutoMovieRecoveryEventRegionSource,
} from "../contracts";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import type { IRecoveryEventRegionTriangle } from "./IRecoveryEventRegionTriangle";

/**
 * Prepare source incidence, exact duplicate/collapse evidence and scalar
 * ranks for reusable event-region queries.
 */
export function createRecoveryEventRegionSource(
  source: IAutoMovieRecoveryEventRegion.ISource,
): IAutoMovieRecoveryEventRegionSource.IResult {
  const size: number = source.verticesMm.length;
  if (
    size === 0 ||
    source.heights.length !== size ||
    source.canon.length !== size
  )
    throw new Error("An aligned nonempty private source is required");
  // Binary64 coordinates are integers in units of 2^-1074 mm.
  function integer(x: number): bigint {
    const { significand, exponent }: IAutoMovieBinary64Dyadic =
      AutoMovieGeometryMath.decomposeFiniteBinary64(x);
    return significand << BigInt(exponent + 1074);
  }
  const encoded: bigint[][] = [];
  for (let i: number = 0; i < size; i++) {
    const p: V = source.verticesMm[i],
      canonical: number = source.canon[i];
    if (
      canonical < 0 ||
      canonical >= size ||
      source.canon[canonical] !== canonical
    )
      throw new Error(
        "Private source positions, heights and canonical addresses must align",
      );
    if (
      source.incidence === "canonical" &&
      (source.heights[i] !== source.heights[canonical] ||
        p.some(
          (x: number, k: number): boolean =>
            x !== source.verticesMm[canonical][k],
        ))
    )
      throw new Error(
        "Canonical incidence must preserve exact positions and scalar heights",
      );
    encoded.push(p.map(integer));
  }
  const ranks: Uint8Array = new Uint8Array(source.triangles.length);
  const duplicate: Set<number> = new Set(),
    collapsed: Set<number> = new Set();
  const sourceEdges: Map<number, number> = new Map();
  // Most low edges name just one face. Index the third address only
  // when distinct faces share the edge, keeping each first occurrence.
  const faces = new Map<number, number | Map<number, number>>();
  function address(vertex: number): number {
    return source.incidence === "raw" ? vertex : source.canon[vertex];
  }
  function pair(a: number, b: number): string {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  }
  for (let i: number = 0; i < source.triangles.length; i++) {
    const t: IRecoveryEventRegionTriangle = source.triangles[i];
    if (t.some((v: number): boolean => v < 0 || v >= size))
      throw new Error(
        "Private source faces require valid original vertex addresses",
      );
    const ids: number[] = t.map(address),
      sorted: number[] = [...ids].sort((a: number, b: number): number => a - b),
      key: number = keyRecoveryMeshEdge(sorted[0], sorted[1]);
    for (let k: number = 0; k < 3; k++) {
      const edge: number = keyRecoveryMeshEdge(ids[k], ids[(k + 1) % 3]);
      sourceEdges.set(edge, (sourceEdges.get(edge) ?? 0) + 1);
    }
    if (new Set(ids).size !== 3) collapsed.add(i);
    const face = faces.get(key);
    const third: number = sorted[2];
    if (face === undefined) faces.set(key, i);
    else {
      let same: number | undefined;
      if (typeof face === "number") {
        const vertices = source.triangles[face];
        const first = Math.max(
          address(vertices[0]),
          address(vertices[1]),
          address(vertices[2]),
        );
        if (first === third) same = face;
        else faces.set(key, new Map([[first, face], [third, i]]));
      } else {
        same = face.get(third);
        if (same === undefined) face.set(third, i);
      }
      if (same !== undefined) {
        duplicate.add(same);
        duplicate.add(i);
      }
    }
    const p: bigint[] = encoded[t[0]],
      u: bigint[] = encoded[t[1]].map(
        (x: bigint, k: number): bigint => x - p[k],
      ),
      v: bigint[] = encoded[t[2]].map(
        (x: bigint, k: number): bigint => x - p[k],
      );
    ranks[i] = u[1] * v[2] !== u[2] * v[1] ||
      u[2] * v[0] !== u[0] * v[2] || u[0] * v[1] !== u[1] * v[0]
      ? 2
      : [...u, ...v].some((x: bigint): boolean => x !== 0n)
        ? 1
        : 0;
  }
  encoded.length = 0;

  return { size, ranks, duplicate, collapsed, sourceEdges, address, pair };
}

type V = IAutoMovieRecoveryEventRegion.ISource["verticesMm"][number];
