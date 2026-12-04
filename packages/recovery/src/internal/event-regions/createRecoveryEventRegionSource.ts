import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieRecoveryEventRegion,
  IAutoMovieRecoveryEventRegionSource,
} from "@automovie/interface";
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
      AutoMovieEngineMath.decomposeFiniteBinary64(x);
    return significand << BigInt(exponent + 1074);
  }
  const encoded: bigint[][] = [];
  for (let i: number = 0; i < size; i++) {
    const p: V = source.verticesMm[i],
      canonical: number = source.canon[i];
    if (
      p.length !== 3 ||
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
  const firstFaces: Map<string, number> = new Map(),
    sourceEdges: Map<string, number> = new Map();
  function address(vertex: number): number {
    return source.incidence === "raw" ? vertex : source.canon[vertex];
  }
  function pair(a: number, b: number): string {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  }
  for (let i: number = 0; i < source.triangles.length; i++) {
    const t: IRecoveryEventRegionTriangle = source.triangles[i];
    if (t.length !== 3 || t.some((v: number): boolean => v < 0 || v >= size))
      throw new Error(
        "Private source faces require valid original vertex addresses",
      );
    const ids: number[] = t.map(address),
      key: string = [...ids]
        .sort((a: number, b: number): number => a - b)
        .join(":");
    for (let k: number = 0; k < 3; k++) {
      const edge: string = `e:${pair(ids[k], ids[(k + 1) % 3])}`;
      sourceEdges.set(edge, (sourceEdges.get(edge) ?? 0) + 1);
    }
    if (new Set(ids).size !== 3) collapsed.add(i);
    if (firstFaces.has(key)) {
      duplicate.add(firstFaces.get(key)!);
      duplicate.add(i);
    } else firstFaces.set(key, i);
    const p: bigint[] = encoded[t[0]],
      u: bigint[] = encoded[t[1]].map(
        (x: bigint, k: number): bigint => x - p[k],
      ),
      v: bigint[] = encoded[t[2]].map(
        (x: bigint, k: number): bigint => x - p[k],
      );
    ranks[i] = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ].some((x: bigint): boolean => x !== 0n)
      ? 2
      : [...u, ...v].some((x: bigint): boolean => x !== 0n)
        ? 1
        : 0;
  }
  encoded.length = 0;
  firstFaces.clear();

  return { size, ranks, duplicate, collapsed, sourceEdges, address, pair };
}

type V = IAutoMovieRecoveryEventRegion.ISource["verticesMm"][number];
