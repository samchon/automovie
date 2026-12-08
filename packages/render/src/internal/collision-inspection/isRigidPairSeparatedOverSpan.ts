import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { IHierarchy } from "./IHierarchy";
import type { IPosedSurface } from "./IPosedSurface";
import type { IRigidSurfaceSnapshot } from "./IRigidSurfaceSnapshot";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { RIGID_SURFACE_SNAPSHOTS } from "./RIGID_SURFACE_SNAPSHOTS";
import { areRigidBoxesSeparated } from "./areRigidBoxesSeparated";
import { areSurfacesSeparated } from "./areSurfacesSeparated";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { readCollisionWorldBox } from "./readCollisionWorldBox";

interface IRigidSpanKinematics {
  readonly c0x: number;
  readonly c0y: number;
  readonly c0z: number;
  readonly c1x: number;
  readonly c1y: number;
  readonly c1z: number;
  readonly radius: number;
  readonly theta: number;
  /** Orthonormal 3x3 column basis of `world0` (9 floats, column-major). */
  readonly r0: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  /** Orthonormal 3x3 column basis of `world1` (9 floats, column-major). */
  readonly r1: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
}

const SCRATCH_INV: THREE.Matrix4 = new THREE.Matrix4();
const SCRATCH_REL0: THREE.Matrix4 = new THREE.Matrix4();
const SCRATCH_REL1: THREE.Matrix4 = new THREE.Matrix4();

/**
 * Prove that two rigid closed surface snapshots cannot cross on a span whose
 * endpoints are already known clear, using Conservative Advancement.
 *
 * Implements the motion-bound separation test of Mirtich (1996), FCL
 * `MeshConservativeAdvancementTraversalNode` (`ae86ecd`,
 * `include/fcl/narrowphase/detail/traversal/distance/mesh_conservative_advancement_traversal_node-inl.h:59-83`,
 * BSD-3-Clause), Bullet3 `btContinuousConvexCollision` (`d3afe761`,
 * `src/BulletCollision/NarrowPhaseCollision/btContinuousConvexCollision.cpp:125-133`,
 * zlib) and Box2D `b2TimeOfImpact` (`8c66146`, `src/distance.c:1271-1286`, MIT):
 *
 * 1. Exact SE(3) co-moving invariance: when both rigid bodies undergo the same
 *    rigid transform (`M_A(t0)^-1 M_B(t0) == M_A(t1)^-1 M_B(t1)`), their
 *    relative separation is constant over `[t0, t1]`.
 * 2. Relative-motion half-span / full-span conservative bound: every point pair
 *    `(x_A(t), x_B(t))` changes separation from `t0` (or `t1`) by at most
 *    `0.5 * ||v_rel|| + 2 * r_A * sin(theta_A / 4) + 2 * r_B * sin(theta_B / 4)`
 *    on its half-span (`[t0, mid]` or `[mid, t1]`), and at most
 *    `||v_rel|| + 2 * r_A * sin(theta_A / 2) + 2 * r_B * sin(theta_B / 2)`
 *    over `[t0, t1]`. Strict separation beyond that margin—checked first by
 *    OBB face-axis SAT (`areRigidBoxesSeparated`) and optionally by exact
 *    dual-BVH triangle distance (`areSurfacesSeparated`)—proves clearance with
 *    zero false negatives under the half-turn motion law.
 */
export function isRigidPairSeparatedOverSpan(
  surfA0: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
  surfA1: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
  surfB0: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
  surfB1: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
  useSurfaceCheck: boolean,
): boolean {
  if (
    surfA0 === undefined ||
    surfA1 === undefined ||
    surfB0 === undefined ||
    surfB1 === undefined ||
    surfA0.owns !== undefined ||
    surfA1.owns !== undefined ||
    surfB0.owns !== undefined ||
    surfB1.owns !== undefined
  )
    return false;

  const snapA0: IRigidSurfaceSnapshot | undefined =
    RIGID_SURFACE_SNAPSHOTS.get(surfA0);
  const snapA1: IRigidSurfaceSnapshot | undefined =
    RIGID_SURFACE_SNAPSHOTS.get(surfA1);
  const snapB0: IRigidSurfaceSnapshot | undefined =
    RIGID_SURFACE_SNAPSHOTS.get(surfB0);
  const snapB1: IRigidSurfaceSnapshot | undefined =
    RIGID_SURFACE_SNAPSHOTS.get(surfB1);
  if (
    snapA0 === undefined ||
    snapA1 === undefined ||
    snapB0 === undefined ||
    snapB1 === undefined
  )
    return false;
  const sameTopologyA: boolean =
    snapA0.topology === snapA1.topology ||
    (snapA0.topology.positions === snapA1.topology.positions &&
      snapA0.topology.triangles.length === snapA1.topology.triangles.length &&
      snapA0.topology.bounds.equals(snapA1.topology.bounds));
  const sameTopologyB: boolean =
    snapB0.topology === snapB1.topology ||
    (snapB0.topology.positions === snapB1.topology.positions &&
      snapB0.topology.triangles.length === snapB1.topology.triangles.length &&
      snapB0.topology.bounds.equals(snapB1.topology.bounds));
  if (
    !sameTopologyA ||
    !sameTopologyB ||
    !snapA0.topology.closed ||
    !snapB0.topology.closed ||
    snapA0.topology.bounds.isEmpty() ||
    snapB0.topology.bounds.isEmpty()
  )
    return false;

  const kinA: IRigidSpanKinematics | null = readRigidSpanKinematics(
    snapA0.topology.bounds,
    snapA0.world,
    snapA1.world,
  );
  const kinB: IRigidSpanKinematics | null = readRigidSpanKinematics(
    snapB0.topology.bounds,
    snapB0.world,
    snapB1.world,
  );
  if (kinA === null || kinB === null) return false;

  if (
    hasInvariantRelativePlacement(
      snapA0.world,
      snapA1.world,
      snapB0.world,
      snapB1.world,
    )
  )
    return true;

  const dvx: number = kinB.c1x - kinB.c0x - (kinA.c1x - kinA.c0x);
  const dvy: number = kinB.c1y - kinB.c0y - (kinA.c1y - kinA.c0y);
  const dvz: number = kinB.c1z - kinB.c0z - (kinA.c1z - kinA.c0z);
  const vRel: number = Math.hypot(dvx, dvy, dvz);

  const boxA0: IAutoMovieSubjectBox = readCollisionWorldBox(
    snapA0.topology.bounds,
    snapA0.world,
  );
  const boxA1: IAutoMovieSubjectBox = readCollisionWorldBox(
    snapA1.topology.bounds,
    snapA1.world,
  );
  const boxB0: IAutoMovieSubjectBox = readCollisionWorldBox(
    snapB0.topology.bounds,
    snapB0.world,
  );
  const boxB1: IAutoMovieSubjectBox = readCollisionWorldBox(
    snapB1.topology.bounds,
    snapB1.world,
  );
  const scale: number = Math.max(
    1,
    Math.abs(boxA0.min.x),
    Math.abs(boxA0.min.y),
    Math.abs(boxA0.min.z),
    Math.abs(boxA0.max.x),
    Math.abs(boxA0.max.y),
    Math.abs(boxA0.max.z),
    Math.abs(boxA1.min.x),
    Math.abs(boxA1.min.y),
    Math.abs(boxA1.min.z),
    Math.abs(boxA1.max.x),
    Math.abs(boxA1.max.y),
    Math.abs(boxA1.max.z),
    Math.abs(boxB0.min.x),
    Math.abs(boxB0.min.y),
    Math.abs(boxB0.min.z),
    Math.abs(boxB0.max.x),
    Math.abs(boxB0.max.y),
    Math.abs(boxB0.max.z),
    Math.abs(boxB1.min.x),
    Math.abs(boxB1.min.y),
    Math.abs(boxB1.min.z),
    Math.abs(boxB1.max.x),
    Math.abs(boxB1.max.y),
    Math.abs(boxB1.max.z),
  );
  const eps: number = 64 * 2 ** -23 * scale;
  let dHalf: number =
    0.5 * vRel +
    2 * kinA.radius * Math.sin(kinA.theta * 0.25) +
    2 * kinB.radius * Math.sin(kinB.theta * 0.25);
  if (kinA.theta <= 0.5 && kinB.theta <= 0.5) {
    const thetaRel: number = relativeRotationAngle(kinA, kinB);
    dHalf = Math.min(
      dHalf,
      coRotatingHalfSpanBound(kinA, kinB, vRel, thetaRel),
      coRotatingHalfSpanBound(kinB, kinA, vRel, thetaRel),
    );
  }
  const mHalf: number = dHalf + eps;
  const mFull: number =
    Math.min(
      vRel +
        2 * kinA.radius * Math.sin(kinA.theta * 0.5) +
        2 * kinB.radius * Math.sin(kinB.theta * 0.5),
      2 * dHalf,
    ) + eps;

  const localA: THREE.Box3 = snapA0.topology.bounds;
  const localB: THREE.Box3 = snapB0.topology.bounds;

  // Tier 1: OBB face-axis SAT (JoltPhysics / FCL).
  const obb0Half: boolean = areRigidBoxesSeparated(
    localA,
    snapA0.world,
    localB,
    snapB0.world,
    mHalf,
  );
  const obb1Half: boolean = areRigidBoxesSeparated(
    localA,
    snapA1.world,
    localB,
    snapB1.world,
    mHalf,
  );
  if (obb0Half && obb1Half) return true;
  if (
    obb0Half &&
    areRigidBoxesSeparated(localA, snapA0.world, localB, snapB0.world, mFull)
  )
    return true;
  if (
    obb1Half &&
    areRigidBoxesSeparated(localA, snapA1.world, localB, snapB1.world, mFull)
  )
    return true;

  if (!useSurfaceCheck) return false;

  // Tier 2: Dual-BVH triangle separation (FCL Conservative Advancement).
  function surfaceSeparatedAt(
    first: AutoMovieRenderInspectionGeometry.IPartSurface,
    second: AutoMovieRenderInspectionGeometry.IPartSurface,
    margin: number,
  ): boolean {
    const readA: CollisionSurfaceRead = first.read();
    if (!readA.success || !readA.surface.closed) return false;
    const readB: CollisionSurfaceRead = second.read();
    if (!readB.success || !readB.surface.closed) return false;
    const posedA: IPosedSurface = readA.surface;
    const posedB: IPosedSurface = readB.surface;
    const treeA: IHierarchy =
      posedA[POSED_TRIANGLES]?.() ?? buildTriangleHierarchy(posedA);
    const treeB: IHierarchy =
      posedB[POSED_TRIANGLES]?.() ?? buildTriangleHierarchy(posedB);
    return areSurfacesSeparated(
      posedA,
      treeA,
      posedB,
      treeB,
      margin + posedA.error + posedB.error,
    );
  }

  const surf0Half: boolean =
    obb0Half || surfaceSeparatedAt(surfA0, surfB0, mHalf);
  const surf1Half: boolean =
    obb1Half || surfaceSeparatedAt(surfA1, surfB1, mHalf);
  if (surf0Half && surf1Half) return true;
  if (surf0Half && surfaceSeparatedAt(surfA0, surfB0, mFull)) return true;
  if (surf1Half && surfaceSeparatedAt(surfA1, surfB1, mFull)) return true;
  return false;
}

/**
 * Extract rigid-body center displacement, bounding radius and rotation angle
 * over a span from two affine world transforms, or null when the placement
 * shears, scales across the span, flips handedness or is non-affine.
 */
function readRigidSpanKinematics(
  localBox: THREE.Box3,
  world0: THREE.Matrix4,
  world1: THREE.Matrix4,
): IRigidSpanKinematics | null {
  const e0: readonly number[] = world0.elements;
  const e1: readonly number[] = world1.elements;
  if (
    e0[3] !== 0 ||
    e0[7] !== 0 ||
    e0[11] !== 0 ||
    e0[15] !== 1 ||
    e1[3] !== 0 ||
    e1[7] !== 0 ||
    e1[11] !== 0 ||
    e1[15] !== 1
  )
    return null;

  const sx0: number = Math.hypot(e0[0]!, e0[1]!, e0[2]!);
  const sy0: number = Math.hypot(e0[4]!, e0[5]!, e0[6]!);
  const sz0: number = Math.hypot(e0[8]!, e0[9]!, e0[10]!);
  const sx1: number = Math.hypot(e1[0]!, e1[1]!, e1[2]!);
  const sy1: number = Math.hypot(e1[4]!, e1[5]!, e1[6]!);
  const sz1: number = Math.hypot(e1[8]!, e1[9]!, e1[10]!);
  if (
    sx0 <= 1e-12 ||
    sy0 <= 1e-12 ||
    sz0 <= 1e-12 ||
    sx1 <= 1e-12 ||
    sy1 <= 1e-12 ||
    sz1 <= 1e-12
  )
    return null;
  if (
    Math.abs(sx1 - sx0) > 1e-5 * Math.max(1, sx0) ||
    Math.abs(sy1 - sy0) > 1e-5 * Math.max(1, sy0) ||
    Math.abs(sz1 - sz0) > 1e-5 * Math.max(1, sz0)
  )
    return null;

  const u0x0: number = e0[0]! / sx0;
  const u0x1: number = e0[1]! / sx0;
  const u0x2: number = e0[2]! / sx0;
  const u0y0: number = e0[4]! / sy0;
  const u0y1: number = e0[5]! / sy0;
  const u0y2: number = e0[6]! / sy0;
  const u0z0: number = e0[8]! / sz0;
  const u0z1: number = e0[9]! / sz0;
  const u0z2: number = e0[10]! / sz0;

  if (
    Math.abs(u0x0 * u0y0 + u0x1 * u0y1 + u0x2 * u0y2) > 1e-4 ||
    Math.abs(u0x0 * u0z0 + u0x1 * u0z1 + u0x2 * u0z2) > 1e-4 ||
    Math.abs(u0y0 * u0z0 + u0y1 * u0z1 + u0y2 * u0z2) > 1e-4
  )
    return null;

  const u1x0: number = e1[0]! / sx1;
  const u1x1: number = e1[1]! / sx1;
  const u1x2: number = e1[2]! / sx1;
  const u1y0: number = e1[4]! / sy1;
  const u1y1: number = e1[5]! / sy1;
  const u1y2: number = e1[6]! / sy1;
  const u1z0: number = e1[8]! / sz1;
  const u1z1: number = e1[9]! / sz1;
  const u1z2: number = e1[10]! / sz1;

  if (
    Math.abs(u1x0 * u1y0 + u1x1 * u1y1 + u1x2 * u1y2) > 1e-4 ||
    Math.abs(u1x0 * u1z0 + u1x1 * u1z1 + u1x2 * u1z2) > 1e-4 ||
    Math.abs(u1y0 * u1z0 + u1y1 * u1z1 + u1y2 * u1z2) > 1e-4
  )
    return null;

  const det0: number =
    u0x0 * (u0y1 * u0z2 - u0y2 * u0z1) -
    u0x1 * (u0y0 * u0z2 - u0y2 * u0z0) +
    u0x2 * (u0y0 * u0z1 - u0y1 * u0z0);
  const det1: number =
    u1x0 * (u1y1 * u1z2 - u1y2 * u1z1) -
    u1x1 * (u1y0 * u1z2 - u1y2 * u1z0) +
    u1x2 * (u1y0 * u1z1 - u1y1 * u1z0);
  if (det0 * det1 <= 0.5) return null;

  const trace: number =
    u0x0 * u1x0 +
    u0x1 * u1x1 +
    u0x2 * u1x2 +
    u0y0 * u1y0 +
    u0y1 * u1y1 +
    u0y2 * u1y2 +
    u0z0 * u1z0 +
    u0z1 * u1z1 +
    u0z2 * u1z2;
  const cosTheta: number = Math.max(-1, Math.min(1, (trace - 1) * 0.5));
  const theta: number = Math.acos(cosTheta);

  const lcx: number = 0.5 * (localBox.min.x + localBox.max.x);
  const lcy: number = 0.5 * (localBox.min.y + localBox.max.y);
  const lcz: number = 0.5 * (localBox.min.z + localBox.max.z);
  const hx: number = 0.5 * (localBox.max.x - localBox.min.x);
  const hy: number = 0.5 * (localBox.max.y - localBox.min.y);
  const hz: number = 0.5 * (localBox.max.z - localBox.min.z);

  return {
    c0x: e0[0]! * lcx + e0[4]! * lcy + e0[8]! * lcz + e0[12]!,
    c0y: e0[1]! * lcx + e0[5]! * lcy + e0[9]! * lcz + e0[13]!,
    c0z: e0[2]! * lcx + e0[6]! * lcy + e0[10]! * lcz + e0[14]!,
    c1x: e1[0]! * lcx + e1[4]! * lcy + e1[8]! * lcz + e1[12]!,
    c1y: e1[1]! * lcx + e1[5]! * lcy + e1[9]! * lcz + e1[13]!,
    c1z: e1[2]! * lcx + e1[6]! * lcy + e1[10]! * lcz + e1[14]!,
    radius: Math.hypot(
      Math.max(sx0, sx1) * hx,
      Math.max(sy0, sy1) * hy,
      Math.max(sz0, sz1) * hz,
    ),
    theta,
    r0: [u0x0, u0x1, u0x2, u0y0, u0y1, u0y2, u0z0, u0z1, u0z2],
    r1: [u1x0, u1x1, u1x2, u1y0, u1y1, u1y2, u1z0, u1z1, u1z2],
  };
}

/**
 * Relative-frame half-span displacement bound of body `other` observed in
 * `frame`'s co-rotating orthonormal basis. Cancels shared parent rotation
 * (e.g. a limb moving with a turning torso) while retaining exact second-order
 * arc sagitta and Lie-commutator bounds for independent motions.
 */
function coRotatingHalfSpanBound(
  frame: IRigidSpanKinematics,
  other: IRigidSpanKinematics,
  vRel: number,
  thetaRel: number,
): number {
  const d0x: number = other.c0x - frame.c0x;
  const d0y: number = other.c0y - frame.c0y;
  const d0z: number = other.c0z - frame.c0z;
  const d1x: number = other.c1x - frame.c1x;
  const d1y: number = other.c1y - frame.c1y;
  const d1z: number = other.c1z - frame.c1z;
  const r0 = frame.r0;
  const r1 = frame.r1;
  // Project center offsets into `frame`'s orthonormal basis: p = R^T * d.
  const p0x: number = r0[0] * d0x + r0[1] * d0y + r0[2] * d0z;
  const p0y: number = r0[3] * d0x + r0[4] * d0y + r0[5] * d0z;
  const p0z: number = r0[6] * d0x + r0[7] * d0y + r0[8] * d0z;
  const p1x: number = r1[0] * d1x + r1[1] * d1y + r1[2] * d1z;
  const p1y: number = r1[3] * d1x + r1[4] * d1y + r1[5] * d1z;
  const p1z: number = r1[6] * d1x + r1[7] * d1y + r1[8] * d1z;
  const relCenterDisp: number = Math.hypot(p1x - p0x, p1y - p0y, p1z - p0z);
  const maxOffset: number = Math.max(
    Math.hypot(d0x, d0y, d0z),
    Math.hypot(d1x, d1y, d1z),
  );
  const sinQuarter: number = Math.sin(frame.theta * 0.25);
  return (
    0.5 * relCenterDisp +
    2 * maxOffset * sinQuarter * sinQuarter +
    vRel * sinQuarter +
    other.radius *
      (2 * Math.sin(thetaRel * 0.25) + 0.5 * frame.theta * other.theta)
  );
}

/** Rotation angle between `R_A0^T * R_B0` and `R_A1^T * R_B1` in `[0, pi]`. */
function relativeRotationAngle(
  a: IRigidSpanKinematics,
  b: IRigidSpanKinematics,
): number {
  const a0: IRigidSpanKinematics["r0"] = a.r0;
  const b0: IRigidSpanKinematics["r0"] = b.r0;
  const a1: IRigidSpanKinematics["r1"] = a.r1;
  const b1: IRigidSpanKinematics["r1"] = b.r1;
  // Compute trace((A0^T B0)^T (A1^T B1)) = sum_{i,j} (A0^T B0)_{ij} (A1^T B1)_{ij}.
  let trace: number = 0;
  for (let i: number = 0; i < 3; ++i) {
    const ai: number = i * 3;
    for (let j: number = 0; j < 3; ++j) {
      const bj: number = j * 3;
      const m0: number =
        a0[ai]! * b0[bj]! + a0[ai + 1]! * b0[bj + 1]! + a0[ai + 2]! * b0[bj + 2]!;
      const m1: number =
        a1[ai]! * b1[bj]! + a1[ai + 1]! * b1[bj + 1]! + a1[ai + 2]! * b1[bj + 2]!;
      trace += m0 * m1;
    }
  }
  const cosTheta: number = Math.max(-1, Math.min(1, (trace - 1) * 0.5));
  return Math.acos(cosTheta);
}

/**
 * Whether two rigid snapshots share an identical relative placement at both
 * span endpoints (`M_A(t0)^-1 * M_B(t0) === M_A(t1)^-1 * M_B(t1)`). Under
 * constant-screw rigid motion (`M(t) = exp(t * xi) * M(0)`), identical
 * relative endpoints imply `M_A(t)^-1 * M_B(t)` is invariant for all `t`.
 */
function hasInvariantRelativePlacement(
  worldA0: THREE.Matrix4,
  worldA1: THREE.Matrix4,
  worldB0: THREE.Matrix4,
  worldB1: THREE.Matrix4,
): boolean {
  if (
    Math.abs(worldA0.determinant()) <= 1e-18 ||
    Math.abs(worldA1.determinant()) <= 1e-18
  )
    return false;
  SCRATCH_INV.copy(worldA0).invert();
  SCRATCH_REL0.multiplyMatrices(SCRATCH_INV, worldB0);
  SCRATCH_INV.copy(worldA1).invert();
  SCRATCH_REL1.multiplyMatrices(SCRATCH_INV, worldB1);
  const a: readonly number[] = SCRATCH_REL0.elements;
  const b: readonly number[] = SCRATCH_REL1.elements;
  for (let i: number = 0; i < 16; ++i) {
    const scale: number = Math.max(1, Math.abs(a[i]!), Math.abs(b[i]!));
    if (Math.abs(a[i]! - b[i]!) > 1e-5 * scale) return false;
  }
  return true;
}
