import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILoosePierced } from "./ILoosePierced";
import { buildBoxTree } from "./buildBoxTree";
import { findBoxes } from "./findBoxes";
import { refitBoxTree } from "./refitBoxTree";

/** Span-scoped reusable topology, box arrays, and refittable facet tree for {@link listPierced}. */
export interface IPiercedCache {
  facets: Uint32Array | null;
  edges: Uint32Array | null;
  crosses: ReadonlyMap<number, ILooseCross> | null;
  sideVerts: Uint32Array;
  lineVerts: Uint32Array;
  around: Float64Array;
  along: Float64Array;
  tree: IBoxTree | null;
}

/**
 * List where edges go through triangles of another part, or of the same one where they have no common point. Points that
 * a hold joins are one.
 *
 * When a span-scoped `cache` is provided, the filtered facet/edge tables and facet `IBoxTree` are built once per span
 * and only refitted on subsequent steps.
 *
 * @param crosses The two parts that are asked for, by the first times the count of all matters plus the second.
 */
export function listPierced(
  { meshes, matters, owners }: Pick<ILooseCase, "meshes" | "matters" | "owners">,
  crosses: ReadonlyMap<number, ILooseCross>,
  places: Float64Array,
  cache?: IPiercedCache,
): readonly ILoosePierced[] {
  if (crosses.size === 0) return [];
  const { facets, edges, joins } = meshes!;
  const isOne = (a: number, b: number): boolean =>
    a === b || (joins !== null && joins[a] === joins[b]);

  let sideVerts: Uint32Array;
  let lineVerts: Uint32Array;
  let around: Float64Array;
  let along: Float64Array;
  let tree: IBoxTree | null;

  if (
    cache !== undefined &&
    cache.facets === facets &&
    cache.edges === edges &&
    cache.crosses === crosses
  ) {
    ({ sideVerts, lineVerts, around, along, tree } = cache);
  } else {
    const asked: Set<number> = new Set();
    for (const { first, second } of crosses.values()) {
      asked.add(first);
      asked.add(second);
    }
    sideVerts = filterFlat(facets, 3, owners, asked);
    lineVerts = filterFlat(edges, 2, owners, asked);
    around = new Float64Array((sideVerts.length / 3) * 6);
    along = new Float64Array(lineVerts.length * 3);
    tree = null;
    if (cache !== undefined) {
      cache.facets = facets;
      cache.edges = edges;
      cache.crosses = crosses;
      cache.sideVerts = sideVerts;
      cache.lineVerts = lineVerts;
      cache.around = around;
      cache.along = along;
      cache.tree = null;
    }
  }

  const sideCount: number = sideVerts.length / 3;
  const lineCount: number = lineVerts.length / 2;
  if (sideCount === 0 || lineCount === 0) return [];

  for (let i: number = 0; i < sideCount; ++i) {
    const a3: number = 3 * sideVerts[3 * i]!;
    const b3: number = 3 * sideVerts[3 * i + 1]!;
    const c3: number = 3 * sideVerts[3 * i + 2]!;
    const ax: number = places[a3]!;
    const ay: number = places[a3 + 1]!;
    const az: number = places[a3 + 2]!;
    const bx: number = places[b3]!;
    const by: number = places[b3 + 1]!;
    const bz: number = places[b3 + 2]!;
    const cx: number = places[c3]!;
    const cy: number = places[c3 + 1]!;
    const cz: number = places[c3 + 2]!;
    const box: number = 6 * i;
    around[box] = Math.min(ax, bx, cx);
    around[box + 1] = Math.min(ay, by, cy);
    around[box + 2] = Math.min(az, bz, cz);
    around[box + 3] = Math.max(ax, bx, cx);
    around[box + 4] = Math.max(ay, by, cy);
    around[box + 5] = Math.max(az, bz, cz);
  }
  for (let i: number = 0; i < lineCount; ++i) {
    const p3: number = 3 * lineVerts[2 * i]!;
    const q3: number = 3 * lineVerts[2 * i + 1]!;
    const px: number = places[p3]!;
    const py: number = places[p3 + 1]!;
    const pz: number = places[p3 + 2]!;
    const qx: number = places[q3]!;
    const qy: number = places[q3 + 1]!;
    const qz: number = places[q3 + 2]!;
    const box: number = 6 * i;
    along[box] = px < qx ? px : qx;
    along[box + 1] = py < qy ? py : qy;
    along[box + 2] = pz < qz ? pz : qz;
    along[box + 3] = px > qx ? px : qx;
    along[box + 4] = py > qy ? py : qy;
    along[box + 5] = pz > qz ? pz : qz;
  }

  if (tree === null) {
    tree = buildBoxTree(around);
    if (cache !== undefined) cache.tree = tree;
  } else {
    refitBoxTree(tree, around);
  }

  const pBuf: [number, number, number] = [0, 0, 0];
  const qBuf: [number, number, number] = [0, 0, 0];
  const aBuf: [number, number, number] = [0, 0, 0];
  const bBuf: [number, number, number] = [0, 0, 0];
  const cBuf: [number, number, number] = [0, 0, 0];
  const triBuf: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ] = [aBuf, bBuf, cBuf];
  const matterCount: number = matters.length;
  const found: ILoosePierced[] = [];

  for (let edge: number = 0; edge < lineCount; ++edge) {
    const p: number = lineVerts[2 * edge]!;
    const q: number = lineVerts[2 * edge + 1]!;
    const ownerP: number = owners[p]!;
    let edgeLoaded: boolean = false;
    for (const facet of findBoxes(tree, around, along, edge)) {
      const a: number = sideVerts[3 * facet]!;
      const b: number = sideVerts[3 * facet + 1]!;
      const c: number = sideVerts[3 * facet + 2]!;
      if (
        isOne(a, p) ||
        isOne(a, q) ||
        isOne(b, p) ||
        isOne(b, q) ||
        isOne(c, p) ||
        isOne(c, q)
      )
        continue;
      const ownerA: number = owners[a]!;
      const lo: number = ownerP < ownerA ? ownerP : ownerA;
      const hi: number = ownerP < ownerA ? ownerA : ownerP;
      const cross: ILooseCross | undefined = crosses.get(lo * matterCount + hi);
      if (cross === undefined) continue;
      if (!edgeLoaded) {
        pBuf[0] = places[3 * p]!;
        pBuf[1] = places[3 * p + 1]!;
        pBuf[2] = places[3 * p + 2]!;
        qBuf[0] = places[3 * q]!;
        qBuf[1] = places[3 * q + 1]!;
        qBuf[2] = places[3 * q + 2]!;
        edgeLoaded = true;
      }
      aBuf[0] = places[3 * a]!;
      aBuf[1] = places[3 * a + 1]!;
      aBuf[2] = places[3 * a + 2]!;
      bBuf[0] = places[3 * b]!;
      bBuf[1] = places[3 * b + 1]!;
      bBuf[2] = places[3 * b + 2]!;
      cBuf[0] = places[3 * c]!;
      cBuf[1] = places[3 * c + 1]!;
      cBuf[2] = places[3 * c + 2]!;
      const hit = AutoMovieGeometryMeshInspectionOperations.readSegmentPiercing(
        pBuf,
        qBuf,
        triBuf,
      );
      if (!hit) continue;
      const [left, right, x, y, z] = hit.shares;
      found.push({
        cross,
        points: [p, q, a, b, c],
        shares: [left!, right!, -x!, -y!, -z!],
      });
    }
  }
  return found;
}

/** Collect elements of `width` indices whose owner is in `asked` into a flat typed array. */
function filterFlat(
  all: Uint32Array,
  width: number,
  owners: readonly number[],
  asked: ReadonlySet<number>,
): Uint32Array {
  let kept: number = 0;
  for (let i: number = 0; i < all.length; i += width)
    if (asked.has(owners[all[i]!]!)) ++kept;
  const out: Uint32Array = new Uint32Array(kept * width);
  let at: number = 0;
  for (let i: number = 0; i < all.length; i += width) {
    if (!asked.has(owners[all[i]!]!)) continue;
    for (let k: number = 0; k < width; ++k) out[at++] = all[i + k]!;
  }
  return out;
}
