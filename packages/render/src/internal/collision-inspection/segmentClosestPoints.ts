import * as THREE from "three";

/**
 * Closest points and separating vector between two line segments `[P, P + A]`
 * and `[Q, Q + B]`.
 *
 * Direct port of FCL `TriangleDistance::segPoints` (`ae86ecd`,
 * `include/fcl/narrowphase/detail/primitive_shape_algorithm/triangle_distance-inl.h:54-167`,
 * BSD-3-Clause, Copyright (c) 2011-2014 Willow Garage, Inc., 2014-2016 Open
 * Source Robotics Foundation; originating from Larsen/Gottschalk/Lin/Manocha
 * PQP). Writes the separating vector `vec` and closest points `x`, `y` into
 * caller-supplied scratch vectors to avoid per-call allocations.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the closest
 * points of two segments
 */
export function segmentClosestPoints(
  p: THREE.Vector3,
  a: THREE.Vector3,
  q: THREE.Vector3,
  b: THREE.Vector3,
  vec: THREE.Vector3,
  x: THREE.Vector3,
  y: THREE.Vector3,
  scratchT: THREE.Vector3,
  scratchTmp: THREE.Vector3,
): void {
  scratchT.subVectors(q, p);
  const aa: number = a.dot(a);
  const bb: number = b.dot(b);
  const ab: number = a.dot(b);
  const at: number = a.dot(scratchT);
  const bt: number = b.dot(scratchT);

  const denom: number = aa * bb - ab * ab;
  const numer: number = at * bb - bt * ab;
  let t: number = denom === 0 ? (numer > 0 ? 1 : 0) : numer / denom;
  if (t <= 0) t = 0;
  else if (t > 1) t = 1;

  const u: number = bb === 0 ? 0 : (t * ab - bt) / bb;
  if (u <= 0) {
    y.copy(q);
    t = aa === 0 ? 0 : at / aa;
    if (t <= 0) {
      x.copy(p);
      vec.subVectors(q, p);
    } else if (t >= 1) {
      x.copy(p).add(a);
      vec.subVectors(q, x);
    } else {
      x.copy(p).addScaledVector(a, t);
      scratchTmp.crossVectors(scratchT, a);
      vec.crossVectors(a, scratchTmp);
    }
  } else if (u >= 1) {
    y.copy(q).add(b);
    t = aa === 0 ? 0 : (ab + at) / aa;
    if (t <= 0) {
      x.copy(p);
      vec.subVectors(y, p);
    } else if (t >= 1) {
      x.copy(p).add(a);
      vec.subVectors(y, x);
    } else {
      x.copy(p).addScaledVector(a, t);
      scratchT.subVectors(y, p);
      scratchTmp.crossVectors(scratchT, a);
      vec.crossVectors(a, scratchTmp);
    }
  } else {
    y.copy(q).addScaledVector(b, u);
    if (t <= 0) {
      x.copy(p);
      scratchTmp.crossVectors(scratchT, b);
      vec.crossVectors(b, scratchTmp);
    } else if (t >= 1) {
      x.copy(p).add(a);
      scratchT.subVectors(q, x);
      scratchTmp.crossVectors(scratchT, b);
      vec.crossVectors(b, scratchTmp);
    } else {
      x.copy(p).addScaledVector(a, t);
      vec.crossVectors(a, b);
      if (vec.dot(scratchT) < 0) vec.negate();
    }
  }
}
