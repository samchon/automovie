import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { IBoxTree } from "./IBoxTree";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILoosePierced } from "./ILoosePierced";
import type { IPiercedCache } from "./IPiercedCache";
import { bindPierced } from "./bindPierced";
import { createPiercedCache } from "./createPiercedCache";
import { findBoxes } from "./findBoxes";
import { fitPiercedTree } from "./fitPiercedTree";

/**
 * List where edges go through triangles of another part, or of the same one where they have no common point. Points that
 * a hold joins are one.
 *
 * With a `cache` the lists of triangles and edges and the tree over the triangles are made once for the same matters, and
 * later calls only fit the tree.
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
  const { joins } = meshes!;
  const isOne = (a: number, b: number): boolean =>
    a === b || (joins !== null && joins[a] === joins[b]);

  const own: IPiercedCache = cache ?? createPiercedCache();
  bindPierced({ meshes, owners }, crosses, own);
  const { sideVerts, lineVerts, around, along } = own;
  const lineCount: number = lineVerts.length / 2;
  if (sideVerts.length === 0 || lineCount === 0) return [];

  const tree: IBoxTree = fitPiercedTree(own, places);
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
  const candidates: number[] = [];

  for (let edge: number = 0; edge < lineCount; ++edge) {
    const p: number = lineVerts[2 * edge]!;
    const q: number = lineVerts[2 * edge + 1]!;
    const ownerP: number = owners[p]!;
    let edgeLoaded: boolean = false;
    for (const facet of findBoxes(tree, around, along, edge, 0, undefined, undefined, candidates)) {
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
