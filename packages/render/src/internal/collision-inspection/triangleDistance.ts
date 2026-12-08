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
  const snl: number = sn.dot(sn);
  const marginSq: number = margin >= 0 ? margin * margin : -1;
  if (marginSq >= 0 && snl > 1e-15) {
    const tp0: number = v.subVectors(s0, t0).dot(sn);
    const tp1: number = v.subVectors(s0, t1).dot(sn);
    const tp2: number = v.subVectors(s0, t2).dot(sn);
    if (tp0 > 0 && tp1 > 0 && tp2 > 0) {
      const nearestPlane: number = Math.min(tp0, tp1, tp2);
      if (nearestPlane * nearestPlane > marginSq * snl) return Infinity;
    } else if (tp0 < 0 && tp1 < 0 && tp2 < 0) {
      const nearestPlane: number = Math.max(tp0, tp1, tp2);
      if (nearestPlane * nearestPlane > marginSq * snl) return Infinity;
    }
  }

  tn.crossVectors(tv0, tv1);
  const tnl: number = tn.dot(tn);
  if (marginSq >= 0 && tnl > 1e-15) {
    const sp0: number = v.subVectors(t0, s0).dot(tn);
    const sp1: number = v.subVectors(t0, s1).dot(tn);
    const sp2: number = v.subVectors(t0, s2).dot(tn);
    if (sp0 > 0 && sp1 > 0 && sp2 > 0) {
      const nearestPlane: number = Math.min(sp0, sp1, sp2);
      if (nearestPlane * nearestPlane > marginSq * tnl) return Infinity;
    } else if (sp0 < 0 && sp1 < 0 && sp2 < 0) {
      const nearestPlane: number = Math.max(sp0, sp1, sp2);
      if (nearestPlane * nearestPlane > marginSq * tnl) return Infinity;
    }
  }

  const sPts: readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [
    s0,
    s1,
    s2,
  ];
  const tPts: readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [
    t0,
    t1,
    t2,
  ];
  const sv: readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [
    sv0,
    sv1,
    sv2,
  ];
  const tv: readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [
    tv0,
    tv1,
    tv2,
  ];

  let shownDisjoint: boolean = false;
  let mindd: number = s0.distanceToSquared(t0) + 1;

  for (let i: number = 0; i < 3; ++i)
    for (let j: number = 0; j < 3; ++j) {
      segmentClosestPoints(
        sPts[i]!,
        sv[i]!,
        tPts[j]!,
        tv[j]!,
        vec,
        p,
        q,
        scratchT,
        scratchTmp,
      );
      v.subVectors(q, p);
      const dd: number = v.dot(v);
      if (dd <= mindd) {
        mindd = dd;
        z.subVectors(sPts[(i + 2) % 3]!, p);
        let a: number = z.dot(vec);
        z.subVectors(tPts[(j + 2) % 3]!, q);
        let b: number = z.dot(vec);
        if (a <= 0 && b >= 0) return Math.sqrt(dd);
        const proj: number = v.dot(vec);
        if (a < 0) a = 0;
        if (b > 0) b = 0;
        if (proj - a + b > 0) shownDisjoint = true;
      }
    }

  if (snl > 1e-15) {
    const tp0: number = v.subVectors(s0, t0).dot(sn);
    const tp1: number = v.subVectors(s0, t1).dot(sn);
    const tp2: number = v.subVectors(s0, t2).dot(sn);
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
      const candidate: THREE.Vector3 = tPts[point]!;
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

  if (tnl > 1e-15) {
    const sp0: number = v.subVectors(t0, s0).dot(tn);
    const sp1: number = v.subVectors(t0, s1).dot(tn);
    const sp2: number = v.subVectors(t0, s2).dot(tn);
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
      const candidate: THREE.Vector3 = sPts[point]!;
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
