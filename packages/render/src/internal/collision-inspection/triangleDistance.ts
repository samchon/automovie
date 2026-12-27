import type * as THREE from "three";

import type { ITriangleDistanceScratch } from "./ITriangleDistanceScratch";
import { createTriangleDistanceScratch } from "./createTriangleDistanceScratch";
import { segmentClosestPoints } from "./segmentClosestPoints";

/**
 * Euclidean distance between two triangles in 3D, returning `0` when the
 * triangles intersect or overlap.
 *
 * Direct port of FCL `TriangleDistance::triDistance` (`ae86ecd`,
 * `include/fcl/narrowphase/detail/primitive_shape_algorithm/triangle_distance-inl.h:171-394`,
 * BSD-3-Clause, Copyright (c) 2011-2014 Willow Garage, Inc., 2014-2016 Open
 * Source Robotics Foundation; originating from Larsen/Gottschalk/Lin/Manocha
 * PQP). When `margin > 0`, applies the separating-plane lower bound on both
 * triangle normals first and returns `Infinity` immediately whenever every
 * vertex of one triangle lies strictly beyond `margin` on one side of the
 * other's supporting plane.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the distance of
 * two triangles
 */
export function triangleDistance(
  s0: THREE.Vector3,
  s1: THREE.Vector3,
  s2: THREE.Vector3,
  t0: THREE.Vector3,
  t1: THREE.Vector3,
  t2: THREE.Vector3,
  scratch: ITriangleDistanceScratch = createTriangleDistanceScratch(),
  margin: number = -1,
): number {
  const {
    sv0,
    sv1,
    sv2,
    tv0,
    tv1,
    tv2,
    vec,
    p,
    q,
    v,
    z,
    scratchT,
    scratchTmp,
    sn,
    tn,
  } = scratch;
  sv0.subVectors(s1, s0);
  sv1.subVectors(s2, s1);
  sv2.subVectors(s0, s2);
  tv0.subVectors(t1, t0);
  tv1.subVectors(t2, t1);
  tv2.subVectors(t0, t2);

  sn.crossVectors(sv0, sv1);
  const snx: number = sn.x;
  const sny: number = sn.y;
  const snz: number = sn.z;
  const snl: number = readNormalSquare(sn, sv0, sv1);
  const marginSq: number = margin >= 0 ? margin * margin : -1;
  let hasTp: boolean = false;
  let tp0: number = 0;
  let tp1: number = 0;
  let tp2: number = 0;
  if (marginSq >= 0 && snl > 0) {
    tp0 = (s0.x - t0.x) * snx + (s0.y - t0.y) * sny + (s0.z - t0.z) * snz;
    tp1 = (s0.x - t1.x) * snx + (s0.y - t1.y) * sny + (s0.z - t1.z) * snz;
    tp2 = (s0.x - t2.x) * snx + (s0.y - t2.y) * sny + (s0.z - t2.z) * snz;
    hasTp = true;
    if (tp0 > 0 && tp1 > 0 && tp2 > 0) {
      const nearestPlane: number = tp0 < tp1
        ? tp0 < tp2
          ? tp0
          : tp2
        : tp1 < tp2
          ? tp1
          : tp2;
      if (nearestPlane * nearestPlane > marginSq * snl) return Infinity;
    } else if (tp0 < 0 && tp1 < 0 && tp2 < 0) {
      const nearestPlane: number = tp0 > tp1
        ? tp0 > tp2
          ? tp0
          : tp2
        : tp1 > tp2
          ? tp1
          : tp2;
      if (nearestPlane * nearestPlane > marginSq * snl) return Infinity;
    }
  }

  tn.crossVectors(tv0, tv1);
  const tnx: number = tn.x;
  const tny: number = tn.y;
  const tnz: number = tn.z;
  const tnl: number = readNormalSquare(tn, tv0, tv1);
  let hasSp: boolean = false;
  let sp0: number = 0;
  let sp1: number = 0;
  let sp2: number = 0;
  if (marginSq >= 0 && tnl > 0) {
    sp0 = (t0.x - s0.x) * tnx + (t0.y - s0.y) * tny + (t0.z - s0.z) * tnz;
    sp1 = (t0.x - s1.x) * tnx + (t0.y - s1.y) * tny + (t0.z - s1.z) * tnz;
    sp2 = (t0.x - s2.x) * tnx + (t0.y - s2.y) * tny + (t0.z - s2.z) * tnz;
    hasSp = true;
    if (sp0 > 0 && sp1 > 0 && sp2 > 0) {
      const nearestPlane: number = sp0 < sp1
        ? sp0 < sp2
          ? sp0
          : sp2
        : sp1 < sp2
          ? sp1
          : sp2;
      if (nearestPlane * nearestPlane > marginSq * tnl) return Infinity;
    } else if (sp0 < 0 && sp1 < 0 && sp2 < 0) {
      const nearestPlane: number = sp0 > sp1
        ? sp0 > sp2
          ? sp0
          : sp2
        : sp1 > sp2
          ? sp1
          : sp2;
      if (nearestPlane * nearestPlane > marginSq * tnl) return Infinity;
    }
  }

  let shownDisjoint: boolean = false;
  let mindd: number = s0.distanceToSquared(t0) + 1;

  for (let i: number = 0; i < 3; ++i) {
    const sPt: THREE.Vector3 = i === 0 ? s0 : i === 1 ? s1 : s2;
    const sEdge: THREE.Vector3 = i === 0 ? sv0 : i === 1 ? sv1 : sv2;
    const sOpp: THREE.Vector3 = i === 0 ? s2 : i === 1 ? s0 : s1;
    for (let j: number = 0; j < 3; ++j) {
      const tPt: THREE.Vector3 = j === 0 ? t0 : j === 1 ? t1 : t2;
      const tEdge: THREE.Vector3 = j === 0 ? tv0 : j === 1 ? tv1 : tv2;
      segmentClosestPoints(
        sPt,
        sEdge,
        tPt,
        tEdge,
        vec,
        p,
        q,
        scratchT,
        scratchTmp,
      );
      v.subVectors(q, p);
      const dd: number = v.x * v.x + v.y * v.y + v.z * v.z;
      if (dd <= mindd) {
        mindd = dd;
        const tOpp: THREE.Vector3 = j === 0 ? t2 : j === 1 ? t0 : t1;
        let a: number =
          (sOpp.x - p.x) * vec.x +
          (sOpp.y - p.y) * vec.y +
          (sOpp.z - p.z) * vec.z;
        let b: number =
          (tOpp.x - q.x) * vec.x +
          (tOpp.y - q.y) * vec.y +
          (tOpp.z - q.z) * vec.z;
        if (a <= 0 && b >= 0) return Math.sqrt(dd);
        const proj: number = v.x * vec.x + v.y * vec.y + v.z * vec.z;
        if (a < 0) a = 0;
        if (b > 0) b = 0;
        if (proj - a + b > 0) shownDisjoint = true;
      }
    }
  }

  if (snl > 0) {
    if (!hasTp) {
      tp0 = (s0.x - t0.x) * snx + (s0.y - t0.y) * sny + (s0.z - t0.z) * snz;
      tp1 = (s0.x - t1.x) * snx + (s0.y - t1.y) * sny + (s0.z - t1.z) * snz;
      tp2 = (s0.x - t2.x) * snx + (s0.y - t2.y) * sny + (s0.z - t2.z) * snz;
    }
    let point: number = -1;
    let tpBest: number = 0;
    if (tp0 > 0 && tp1 > 0 && tp2 > 0) {
      point = tp0 < tp1 ? 0 : 1;
      tpBest = tp0 < tp1 ? tp0 : tp1;
      if (tp2 < tpBest) {
        point = 2;
        tpBest = tp2;
      }
    } else if (tp0 < 0 && tp1 < 0 && tp2 < 0) {
      point = tp0 > tp1 ? 0 : 1;
      tpBest = tp0 > tp1 ? tp0 : tp1;
      if (tp2 > tpBest) {
        point = 2;
        tpBest = tp2;
      }
    }
    if (point >= 0) {
      shownDisjoint = true;
      const candidate: THREE.Vector3 = point === 0 ? t0 : point === 1 ? t1 : t2;
      v.subVectors(candidate, s0);
      z.crossVectors(sn, sv0);
      if (v.dot(z) > 0) {
        v.subVectors(candidate, s1);
        z.crossVectors(sn, sv1);
        if (v.dot(z) > 0) {
          v.subVectors(candidate, s2);
          z.crossVectors(sn, sv2);
          if (v.dot(z) > 0) return Math.abs(tpBest) / Math.sqrt(snl);
        }
      }
    }
  }

  if (tnl > 0) {
    if (!hasSp) {
      sp0 = (t0.x - s0.x) * tnx + (t0.y - s0.y) * tny + (t0.z - s0.z) * tnz;
      sp1 = (t0.x - s1.x) * tnx + (t0.y - s1.y) * tny + (t0.z - s1.z) * tnz;
      sp2 = (t0.x - s2.x) * tnx + (t0.y - s2.y) * tny + (t0.z - s2.z) * tnz;
    }
    let point: number = -1;
    let spBest: number = 0;
    if (sp0 > 0 && sp1 > 0 && sp2 > 0) {
      point = sp0 < sp1 ? 0 : 1;
      spBest = sp0 < sp1 ? sp0 : sp1;
      if (sp2 < spBest) {
        point = 2;
        spBest = sp2;
      }
    } else if (sp0 < 0 && sp1 < 0 && sp2 < 0) {
      point = sp0 > sp1 ? 0 : 1;
      spBest = sp0 > sp1 ? sp0 : sp1;
      if (sp2 > spBest) {
        point = 2;
        spBest = sp2;
      }
    }
    if (point >= 0) {
      shownDisjoint = true;
      const candidate: THREE.Vector3 = point === 0 ? s0 : point === 1 ? s1 : s2;
      v.subVectors(candidate, t0);
      z.crossVectors(tn, tv0);
      if (v.dot(z) > 0) {
        v.subVectors(candidate, t1);
        z.crossVectors(tn, tv1);
        if (v.dot(z) > 0) {
          v.subVectors(candidate, t2);
          z.crossVectors(tn, tv2);
          if (v.dot(z) > 0) return Math.abs(spBest) / Math.sqrt(tnl);
        }
      }
    }
  }

  return shownDisjoint ? Math.sqrt(mindd) : 0;
}

/**
 * Squared length of a triangle's normal, or `0` when its corners cannot be told
 * from points on one line.
 *
 * Each component of the cross product is wrong by at most `3 u |a| |b|`, which
 * makes `sqrt(27) u |a| |b|` for its length. The test scales with the triangle,
 * so a small one keeps its plane.
 */
function readNormalSquare(
  normal: THREE.Vector3,
  first: THREE.Vector3,
  second: THREE.Vector3,
): number {
  const square: number = normal.lengthSq();
  return square >
    27 * ((Number.EPSILON / 2) * (Number.EPSILON / 2)) * first.lengthSq() * second.lengthSq()
    ? square
    : 0;
}
