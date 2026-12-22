import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieProjectSoftClothSelfContact as Cloth,
} from "@automovie/interface";

import type { IIndexedClothContact } from "./IIndexedClothContact";
import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";
import type { IndexedClothStencil } from "./IndexedClothStencil";
import type { IndexedClothSweptQuery } from "./IndexedClothSweptQuery";
import type { ProjectIndexedClothContact } from "./ProjectIndexedClothContact";
import type { RefitIndexedClothSweptTree } from "./RefitIndexedClothSweptTree";
import { indexedClothCoincidentNormal } from "./indexedClothCoincidentNormal";
import { indexedClothEdgeWeights } from "./indexedClothEdgeWeights";
import { prepareIndexedClothSweptTree } from "./prepareIndexedClothSweptTree";
import { separateIndexedClothStencil } from "./separateIndexedClothStencil";

const FILM_REFINEMENT = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT;
const closestPointOnTriangle = AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle;

interface IMutableVector3 {
  x: number;
  y: number;
  z: number;
}

function setPoint(out: IMutableVector3, values: ArrayLike<number>, id: number): void {
  const base: number = 3 * id;
  out.x = values[base]!;
  out.y = values[base + 1]!;
  out.z = values[base + 2]!;
}

/**
 * Prepare swept face and edge bounds and mass-weighted contact stencils
 * over admitted indexed features.
 *
 * Bridson, Fedkiw and Anderson (2002), sections 6 and 7.1, describes the
 * refitted hierarchy and contact weights. A separating plane bounds the next
 * advance, as in FCL ae86ecde, conservative advancement (BSD-3-Clause).
 */
export function prepareIndexedClothSelfContact({
  count,
  triangles,
  edges,
  thickness,
  friction,
}: IIndexedClothContact): () => ProjectIndexedClothContact {
  const points: IndexedClothFeature[] = Array.from(
    { length: count },
    (_: unknown, index: number): IndexedClothFeature => [index],
  );
  const gap: number = 2 * thickness;
  const tolerance: number = FILM_REFINEMENT;
  const prepareFaces: ReturnType<typeof prepareIndexedClothSweptTree> =
    prepareIndexedClothSweptTree(triangles, gap);
  const prepareEdges: ReturnType<typeof prepareIndexedClothSweptTree> =
    prepareIndexedClothSweptTree(edges, gap);

  function preparePass(): ProjectIndexedClothContact {
    const refitFaces: RefitIndexedClothSweptTree = prepareFaces();
    const refitEdges: RefitIndexedClothSweptTree = prepareEdges();
    const faceWeights: Float64Array = new Float64Array(3);
    const startA: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const startB: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const startC: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const startD: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const endA: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const endB: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const endC: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const endD: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const curA: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const curB: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const curC: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const curD: IMutableVector3 = { x: 0, y: 0, z: 0 };
    const relVec: IMutableVector3 = { x: 0, y: 0, z: 0 };
    return (moment: IndexedClothMoment): Cloth.IResult => {
      const queryFaces: IndexedClothSweptQuery = refitFaces(moment);
      const queryEdges: IndexedClothSweptQuery = refitEdges(moment);
      const result: Cloth.IResult = { faces: 0, edges: 0, swept: 0 };

      function project(id0: number, id1: number, id2: number, id3: number, split: 1 | 2): void {
        const { position, predicted, inverseMass }: IndexedClothMoment = moment;
        const inv0: number = inverseMass[id0]!;
        const inv1: number = inverseMass[id1]!;
        const inv2: number = inverseMass[id2]!;
        const inv3: number = inverseMass[id3]!;
        if (inv0 === 0 && inv1 === 0 && inv2 === 0 && inv3 === 0) return;
        setPoint(startA, position, id0);
        setPoint(startB, position, id1);
        setPoint(startC, position, id2);
        setPoint(startD, position, id3);
        setPoint(endA, predicted, id0);
        setPoint(endB, predicted, id1);
        setPoint(endC, predicted, id2);
        setPoint(endD, predicted, id3);
        if (
          separateIndexedClothStencil(
            startA, startB, startC, startD, endA, endB, endC, endD, split, gap,
          )
        )
          return;
        const d0x: number = endA.x - startA.x;
        const d0y: number = endA.y - startA.y;
        const d0z: number = endA.z - startA.z;
        const d1x: number = endB.x - startB.x;
        const d1y: number = endB.y - startB.y;
        const d1z: number = endB.z - startB.z;
        const d2x: number = endC.x - startC.x;
        const d2y: number = endC.y - startC.y;
        const d2z: number = endC.z - startC.z;
        const d3x: number = endD.x - startD.x;
        const d3y: number = endD.y - startD.y;
        const d3z: number = endD.z - startD.z;
        let time: number = 0;
        for (;;) {
          curA.x = startA.x + d0x * time;
          curA.y = startA.y + d0y * time;
          curA.z = startA.z + d0z * time;
          curB.x = startB.x + d1x * time;
          curB.y = startB.y + d1y * time;
          curB.z = startB.z + d1z * time;
          curC.x = startC.x + d2x * time;
          curC.y = startC.y + d2y * time;
          curC.z = startC.z + d2z * time;
          curD.x = startD.x + d3x * time;
          curD.y = startD.y + d3y * time;
          curD.z = startD.z + d3z * time;
          let w0: number;
          let w1: number;
          let w2: number;
          let w3: number;
          if (split === 1) {
            closestPointOnTriangle(
              curA.x, curA.y, curA.z,
              curB.x, curB.y, curB.z,
              curC.x, curC.y, curC.z,
              curD.x, curD.y, curD.z,
              faceWeights,
            );
            w0 = 1;
            w1 = 0 - faceWeights[0]!;
            w2 = 0 - faceWeights[1]!;
            w3 = 0 - faceWeights[2]!;
          } else {
            const ew: IndexedClothStencil = indexedClothEdgeWeights(curA, curB, curC, curD);
            w0 = ew[0];
            w1 = ew[1];
            w2 = ew[2];
            w3 = ew[3];
          }
          // Exact order matching weightIndexedClothStencil([a, b, c, d], weights):
          let sepX: number = 0;
          let sepY: number = 0;
          let sepZ: number = 0;
          sepX += (curB.x - curA.x) * w1;
          sepY += (curB.y - curA.y) * w1;
          sepZ += (curB.z - curA.z) * w1;
          sepX += (curC.x - curA.x) * w2;
          sepY += (curC.y - curA.y) * w2;
          sepZ += (curC.z - curA.z) * w2;
          sepX += (curD.x - curA.x) * w3;
          sepY += (curD.y - curA.y) * w3;
          sepZ += (curD.z - curA.z) * w3;
          const distance: number = Math.sqrt(sepX * sepX + sepY * sepY + sepZ * sepZ);

          let rX: number = 0;
          let rY: number = 0;
          let rZ: number = 0;
          rX += (d1x - d0x) * w1;
          rY += (d1y - d0y) * w1;
          rZ += (d1z - d0z) * w1;
          rX += (d2x - d0x) * w2;
          rY += (d2y - d0y) * w2;
          rZ += (d2z - d0z) * w2;
          rX += (d3x - d0x) * w3;
          rY += (d3y - d0y) * w3;
          rZ += (d3z - d0z) * w3;

          let nx: number;
          let ny: number;
          let nz: number;
          if (distance > 0) {
            const invDist: number = 1 / distance;
            nx = sepX * invDist;
            ny = sepY * invDist;
            nz = sepZ * invDist;
          } else {
            relVec.x = rX;
            relVec.y = rY;
            relVec.z = rZ;
            const n = indexedClothCoincidentNormal(curA, curB, curC, curD, split, relVec);
            nx = n.x;
            ny = n.y;
            nz = n.z;
          }
          if (distance - gap > tolerance) {
            let closing: number = 0;
            if (split === 1) {
              const c1: number = nx * (d1x - d0x) + ny * (d1y - d0y) + nz * (d1z - d0z);
              if (c1 > closing) closing = c1;
              const c2: number = nx * (d2x - d0x) + ny * (d2y - d0y) + nz * (d2z - d0z);
              if (c2 > closing) closing = c2;
              const c3: number = nx * (d3x - d0x) + ny * (d3y - d0y) + nz * (d3z - d0z);
              if (c3 > closing) closing = c3;
            } else {
              const c02: number = nx * (d2x - d0x) + ny * (d2y - d0y) + nz * (d2z - d0z);
              if (c02 > closing) closing = c02;
              const c03: number = nx * (d3x - d0x) + ny * (d3y - d0y) + nz * (d3z - d0z);
              if (c03 > closing) closing = c03;
              const c12: number = nx * (d2x - d1x) + ny * (d2y - d1y) + nz * (d2z - d1z);
              if (c12 > closing) closing = c12;
              const c13: number = nx * (d3x - d1x) + ny * (d3y - d1y) + nz * (d3z - d1z);
              if (c13 > closing) closing = c13;
            }
            if (closing === 0) return;
            const next: number = time + (distance - gap) / closing;
            if (next > 1) return;
            if (next > time) {
              time = next;
              continue;
            }
          }
          const approach: number = rX * nx + rY * ny + rZ * nz;
          const remaining: number = 1 - time;
          const push: number = gap - distance - remaining * approach;
          if (push <= 0) return;
          const mass: number =
            inv0 * (w0 * w0) +
            inv1 * (w1 * w1) +
            inv2 * (w2 * w2) +
            inv3 * (w3 * w3);
          if (mass === 0) return;

          const slideX: number = (rX + nx * -approach) * remaining;
          const slideY: number = (rY + ny * -approach) * remaining;
          const slideZ: number = (rZ + nz * -approach) * remaining;
          const slideLength: number = Math.sqrt(slideX * slideX + slideY * slideY + slideZ * slideZ);
          const slip: number = slideLength > 0 ? -Math.min(1, (friction * push) / slideLength) : 0;
          const corrX: number = nx * push + slideX * slip;
          const corrY: number = ny * push + slideY * slip;
          const corrZ: number = nz * push + slideZ * slip;

          const s0: number = (inv0 * w0) / mass;
          const b0: number = 3 * id0;
          predicted[b0]! += s0 * corrX;
          predicted[b0 + 1]! += s0 * corrY;
          predicted[b0 + 2]! += s0 * corrZ;
          const s1: number = (inv1 * w1) / mass;
          const b1: number = 3 * id1;
          predicted[b1]! += s1 * corrX;
          predicted[b1 + 1]! += s1 * corrY;
          predicted[b1 + 2]! += s1 * corrZ;
          const s2: number = (inv2 * w2) / mass;
          const b2: number = 3 * id2;
          predicted[b2]! += s2 * corrX;
          predicted[b2 + 1]! += s2 * corrY;
          predicted[b2 + 2]! += s2 * corrZ;
          const s3: number = (inv3 * w3) / mass;
          const b3: number = 3 * id3;
          predicted[b3]! += s3 * corrX;
          predicted[b3 + 1]! += s3 * corrY;
          predicted[b3 + 2]! += s3 * corrZ;
          if (split === 1) ++result.faces;
          else ++result.edges;
          if (time > 0 && time < 1) ++result.swept;
          return;
        }
      }

      for (let point: number = 0; point < count; ++point) {
        queryFaces(points[point]!, 0, (slot: number): void => {
          const face: [number, number, number] = triangles[slot]!;
          const f0: number = face[0];
          const f1: number = face[1];
          const f2: number = face[2];
          if (f0 !== point && f1 !== point && f2 !== point)
            project(point, f0, f1, f2, 1);
        });
      }
      for (let at: number = 0; at + 1 < edges.length; ++at) {
        const edge: [number, number] = edges[at]!;
        const e0: number = edge[0];
        const e1: number = edge[1];
        queryEdges(edge, at + 1, (slot: number): void => {
          const other: [number, number] = edges[slot]!;
          const o0: number = other[0];
          const o1: number = other[1];
          if (e0 !== o0 && e1 !== o0 && e0 !== o1 && e1 !== o1)
            project(e0, e1, o0, o1, 2);
        });
      }
      return result;
    };
  }

  return (): ProjectIndexedClothContact => {
    let project: ProjectIndexedClothContact | undefined;
    let active: boolean = false;
    return (moment: IndexedClothMoment): Cloth.IResult => {
      // Each run owns its buffers. A nested readIndexedClothPoint needs its own live bounds.
      if (active) return preparePass()(moment);
      project ??= preparePass();
      active = true;
      try {
        return project(moment);
      } finally {
        active = false;
      }
    };
  };
}
