import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { IRigidSurfaceSnapshot } from "./IRigidSurfaceSnapshot";
import { areLocalRigidSurfacesSeparated } from "./areLocalRigidSurfacesSeparated";
import { readCollisionWorldBox } from "./readCollisionWorldBox";

interface IRigidInterpKinematics {
  readonly c0x: number;
  readonly c0y: number;
  readonly c0z: number;
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly lcx: number;
  readonly lcy: number;
  readonly lcz: number;
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  readonly hx: number;
  readonly hy: number;
  readonly hz: number;
  readonly radius: number;
  readonly omega: number;
  readonly axisX: number;
  readonly axisY: number;
  readonly axisZ: number;
  readonly wx: number;
  readonly wy: number;
  readonly wz: number;
  /** Orthonormal 3x3 column basis of `world0` (9 floats, column-major). */
  readonly u0: readonly [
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

/**
 * Prove that two rigid closed surface snapshots cannot cross on `[t0, t1]`
 * (whose endpoints are already known clear) using iterative directional
 * Conservative Advancement.
 *
 * Ports Bullet3 `btContinuousConvexCollision::calcTimeOfImpact` (`d3afe76132fc`,
 * `src/BulletCollision/NarrowPhaseCollision/btContinuousConvexCollision.cpp:90-185`,
 * zlib license), FCL `InterpMotion` & `MeshConservativeAdvancementTraversalNode`
 * (`ae86ecde7880`, `include/fcl/math/motion/interp_motion-inl.h:129-204`,
 * `include/fcl/narrowphase/detail/traversal/distance/mesh_conservative_advancement_traversal_node-inl.h:112-230`,
 * BSD-3-Clause), and Mirtich (1996):
 *
 * 1. Exact E(3) co-moving invariance: when `M_A(t0)^-1 M_B(t0) == M_A(t1)^-1 M_B(t1)`,
 *    relative separation is constant over `[t0, t1]`.
 * 2. Tier 1 (Convex OBB Directional Conservative Advancement): steps `t` from
 *    `0` toward `1` by testing the 15 OBB SAT axes plus the center-to-center
 *    axis at `(M_A(t), M_B(t))`, computing each axis's exact directional
 *    closing-speed upper bound `mu(n) = (v_A - v_B)·n + ||w_A x n||*r_A + ||w_B x n||*r_B`,
 *    and advancing by the largest safe `dt = gap(n) / mu(n)`. Works identically
 *    for proper rotations (`det = +1`) and reflected rigid placements
 *    (`det = -1`) because `U1 * U0^T` is always in `SO(3)`.
 * 3. Tier 2 (Local-Space Dual-BVH Mesh Conservative Advancement): when OBBs
 *    overlap at some `t < 1` and `useSurfaceCheck` is enabled, evaluates exact
 *    surface separation directly on cached local triangle BVHs via
 *    `areLocalRigidSurfacesSeparated` without posing full vertex buffers or
 *    refitting world BVHs.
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

  const snapA0: IRigidSurfaceSnapshot | undefined = surfA0.rigidSnapshot;
  const snapA1: IRigidSurfaceSnapshot | undefined = surfA1.rigidSnapshot;
  const snapB0: IRigidSurfaceSnapshot | undefined = surfB0.rigidSnapshot;
  const snapB1: IRigidSurfaceSnapshot | undefined = surfB1.rigidSnapshot;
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

  const kinA: IRigidInterpKinematics | null = readRigidInterpKinematics(
    snapA0.topology.bounds,
    snapA0.world,
    snapA1.world,
  );
  const kinB: IRigidInterpKinematics | null = readRigidInterpKinematics(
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
  const eps: number = EPS_SCALE * scale;

  // Tier 1: Iterative directional OBB Conservative Advancement.
  const ua: Float64Array = new Float64Array(9);
  const ub: Float64Array = new Float64Array(9);
  let t: number = 0;
  for (let iter: number = 0; iter < MAX_OBB_CA_ITERS; ++iter) {
    const dt: number = obbConservativeStep(kinA, kinB, t, eps, ua, ub);
    if (dt < 0) return true;
    if (dt === 0) break;
    t += dt;
    if (t >= 1) return true;
  }

  if (!useSurfaceCheck) return false;

  // Tier 2: Local-space dual-BVH Mesh Conservative Advancement over `[t, 1]`.
  const dvx: number = kinB.vx - kinA.vx;
  const dvy: number = kinB.vy - kinA.vy;
  const dvz: number = kinB.vz - kinA.vz;
  const vMax: number =
    Math.hypot(dvx, dvy, dvz) +
    kinA.omega * kinA.radius +
    kinB.omega * kinB.radius;
  const poseSlack: number = EPS_SCALE * scale;
  const surfMarginBase: number = eps + poseSlack;

  if (vMax <= 1e-12) {
    return (
      areLocalRigidSurfacesSeparated(
        snapA0.topology,
        snapA0.world,
        snapB0.topology,
        snapB0.world,
        surfMarginBase,
      ) !== null
    );
  }

  // Symmetric endpoint half-span check first (zero matrix interpolation when
  // `[0, 1]` is already cleared by the endpoint surface distances).
  const remainFull: number = (1 - t) * vMax;
  const halfMargin: number = 0.5 * remainFull + surfMarginBase;
  const matA: THREE.Matrix4 = new THREE.Matrix4();
  const matB: THREE.Matrix4 = new THREE.Matrix4();
  writeInterpolatedMatrix(kinA, t, matA, ua);
  writeInterpolatedMatrix(kinB, t, matB, ua);
  const atStartFull: number | null = areLocalRigidSurfacesSeparated(
    snapA0.topology,
    matA,
    snapB0.topology,
    matB,
    remainFull + surfMarginBase,
  );
  if (atStartFull !== null) return true;

  const atStartHalf: boolean =
    areLocalRigidSurfacesSeparated(
      snapA0.topology,
      matA,
      snapB0.topology,
      matB,
      halfMargin,
    ) !== null;
  const atEndHalf: boolean =
    areLocalRigidSurfacesSeparated(
      snapA0.topology,
      snapA1.world,
      snapB0.topology,
      snapB1.world,
      halfMargin,
    ) !== null;
  if (atStartHalf && atEndHalf) return true;
  if (
    atEndHalf &&
    areLocalRigidSurfacesSeparated(
      snapA0.topology,
      snapA1.world,
      snapB0.topology,
      snapB1.world,
      remainFull + surfMarginBase,
    ) !== null
  )
    return true;

  // Iterative Conservative Advancement over `[t, 1]` using local-space dual-BVH
  // distance lower bounds.
  let meshT: number = t;
  for (let iter: number = 0; iter < MAX_MESH_CA_ITERS; ++iter) {
    writeInterpolatedMatrix(kinA, meshT, matA, ua);
    writeInterpolatedMatrix(kinB, meshT, matB, ua);
    const dist: number | null = areLocalRigidSurfacesSeparated(
      snapA0.topology,
      matA,
      snapB0.topology,
      matB,
      surfMarginBase,
    );
    if (dist === null) return false;
    const effectiveDist: number =
      dist < 1e30 ? dist : surfMarginBase + 0.05 * (1 - meshT) * vMax;
    const step: number = (effectiveDist - surfMarginBase) / vMax;
    if (step <= 1e-4) return false;
    meshT += step;
    if (meshT >= 1) return true;
    const tailRemain: number = (1 - meshT) * vMax;
    if (
      areLocalRigidSurfacesSeparated(
        snapA0.topology,
        snapA1.world,
        snapB0.topology,
        snapB1.world,
        tailRemain + surfMarginBase,
      ) !== null
    )
      return true;
  }

  return false;
}
/** Exact binary64 value of `64 * 2^-23` (`2^-17`). */
const EPS_SCALE: number = 64 / 8_388_608;

const MAX_OBB_CA_ITERS: number = 16;

const MAX_MESH_CA_ITERS: number = 8;

function norm3(x: number, y: number, z: number): number {
  const sq: number = x * x + y * y + z * z;
  return sq >= 1e-300 && sq <= 1e300 ? Math.sqrt(sq) : Math.hypot(x, y, z);
}

/**
 * Evaluate `U(t) = Rodrigues(axis, t * omega) * U0` into a 9-float column-major
 * scratch buffer. Preserves exact orthonormality for both `det = +1` and
 * reflected `det = -1` placements.
 */
function evalBasisAt(
  kin: IRigidInterpKinematics,
  t: number,
  out: Float64Array,
): void {
  const u0: IRigidInterpKinematics["u0"] = kin.u0;
  const angle: number = kin.omega * t;
  if (angle <= 1e-12) {
    for (let i: number = 0; i < 9; ++i) out[i] = u0[i]!;
    return;
  }
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  const omc: number = 1 - c;
  const kx: number = kin.axisX;
  const ky: number = kin.axisY;
  const kz: number = kin.axisZ;

  const r00: number = c + kx * kx * omc;
  const r01: number = kx * ky * omc - kz * s;
  const r02: number = kx * kz * omc + ky * s;
  const r10: number = ky * kx * omc + kz * s;
  const r11: number = c + ky * ky * omc;
  const r12: number = ky * kz * omc - kx * s;
  const r20: number = kz * kx * omc - ky * s;
  const r21: number = kz * ky * omc + kx * s;
  const r22: number = c + kz * kz * omc;

  for (let col: number = 0; col < 3; ++col) {
    const base: number = col * 3;
    const x: number = u0[base]!;
    const y: number = u0[base + 1]!;
    const z: number = u0[base + 2]!;
    out[base] = r00 * x + r01 * y + r02 * z;
    out[base + 1] = r10 * x + r11 * y + r12 * z;
    out[base + 2] = r20 * x + r21 * y + r22 * z;
  }
}

/** Write the interpolated world transform `M(t)` into `out`. */
function writeInterpolatedMatrix(
  kin: IRigidInterpKinematics,
  t: number,
  out: THREE.Matrix4,
  ua: Float64Array,
): void {
  evalBasisAt(kin, t, ua);
  const e: number[] = out.elements;
  const cx: number = kin.c0x + kin.vx * t;
  const cy: number = kin.c0y + kin.vy * t;
  const cz: number = kin.c0z + kin.vz * t;

  e[0] = ua[0]! * kin.sx;
  e[1] = ua[1]! * kin.sx;
  e[2] = ua[2]! * kin.sx;
  e[3] = 0;
  e[4] = ua[3]! * kin.sy;
  e[5] = ua[4]! * kin.sy;
  e[6] = ua[5]! * kin.sy;
  e[7] = 0;
  e[8] = ua[6]! * kin.sz;
  e[9] = ua[7]! * kin.sz;
  e[10] = ua[8]! * kin.sz;
  e[11] = 0;
  e[12] = cx - (e[0] * kin.lcx + e[4] * kin.lcy + e[8] * kin.lcz);
  e[13] = cy - (e[1] * kin.lcx + e[5] * kin.lcy + e[9] * kin.lcz);
  e[14] = cz - (e[2] * kin.lcx + e[6] * kin.lcy + e[10] * kin.lcz);
  e[15] = 1;
}

/**
 * Compute the largest safe conservative time advance `dt` from instant `t`
 * across all 15 OBB SAT axes plus the center-to-center axis.
 *
 * Returns `-1` when a separating axis proves non-closing separation for
 * the remainder of `[t, 1]`, `0` when the OBBs are within `eps`, or a positive
 * safe step `dt`.
 */
function obbConservativeStep(
  kinA: IRigidInterpKinematics,
  kinB: IRigidInterpKinematics,
  t: number,
  eps: number,
  ua: Float64Array,
  ub: Float64Array,
): number {
  evalBasisAt(kinA, t, ua);
  evalBasisAt(kinB, t, ub);

  const dx: number = kinB.c0x + kinB.vx * t - (kinA.c0x + kinA.vx * t);
  const dy: number = kinB.c0y + kinB.vy * t - (kinA.c0y + kinA.vy * t);
  const dz: number = kinB.c0z + kinB.vz * t - (kinA.c0z + kinA.vz * t);
  const rvx: number = kinA.vx - kinB.vx;
  const rvy: number = kinA.vy - kinB.vy;
  const rvz: number = kinA.vz - kinB.vz;
  const ua0: number = ua[0]!;
  const ua1: number = ua[1]!;
  const ua2: number = ua[2]!;
  const ua3: number = ua[3]!;
  const ua4: number = ua[4]!;
  const ua5: number = ua[5]!;
  const ua6: number = ua[6]!;
  const ua7: number = ua[7]!;
  const ua8: number = ua[8]!;
  const ub0: number = ub[0]!;
  const ub1: number = ub[1]!;
  const ub2: number = ub[2]!;
  const ub3: number = ub[3]!;
  const ub4: number = ub[4]!;
  const ub5: number = ub[5]!;
  const ub6: number = ub[6]!;
  const ub7: number = ub[7]!;
  const ub8: number = ub[8]!;

  let bestDt: number = 0;

  function testAxis(ax: number, ay: number, az: number): boolean {
    const len: number = norm3(ax, ay, az);
    if (len <= 1e-10) return false;
    let nx: number = ax / len;
    let ny: number = ay / len;
    let nz: number = az / len;
    let centerDist: number = nx * dx + ny * dy + nz * dz;
    if (centerDist < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
      centerDist = -centerDist;
    }
    const rA: number =
      kinA.hx * Math.abs(nx * ua0 + ny * ua1 + nz * ua2) +
      kinA.hy * Math.abs(nx * ua3 + ny * ua4 + nz * ua5) +
      kinA.hz * Math.abs(nx * ua6 + ny * ua7 + nz * ua8);
    const rB: number =
      kinB.hx * Math.abs(nx * ub0 + ny * ub1 + nz * ub2) +
      kinB.hy * Math.abs(nx * ub3 + ny * ub4 + nz * ub5) +
      kinB.hz * Math.abs(nx * ub6 + ny * ub7 + nz * ub8);
    const gap: number = centerDist - rA - rB - eps;
    if (gap <= 0) return false;

    const linClose: number = rvx * nx + rvy * ny + rvz * nz;
    const wAx: number = kinA.wy * nz - kinA.wz * ny;
    const wAy: number = kinA.wz * nx - kinA.wx * nz;
    const wAz: number = kinA.wx * ny - kinA.wy * nx;
    const wBx: number = kinB.wy * nz - kinB.wz * ny;
    const wBy: number = kinB.wz * nx - kinB.wx * nz;
    const wBz: number = kinB.wx * ny - kinB.wy * nx;
    const mu: number =
      linClose +
      norm3(wAx, wAy, wAz) * kinA.radius +
      norm3(wBx, wBy, wBz) * kinB.radius;
    if (mu <= 1e-12) return true;
    const dt: number = gap / mu;
    if (dt > bestDt) bestDt = dt;
    return false;
  }

  // 6 face axes (A then B) + center-to-center axis.
  if (
    testAxis(ua0, ua1, ua2) ||
    testAxis(ua3, ua4, ua5) ||
    testAxis(ua6, ua7, ua8) ||
    testAxis(ub0, ub1, ub2) ||
    testAxis(ub3, ub4, ub5) ||
    testAxis(ub6, ub7, ub8) ||
    testAxis(dx, dy, dz)
  )
    return -1;

  // 9 edge-cross axes `uA_i x uB_j`.
  for (let i: number = 0; i < 3; ++i) {
    const ai: number = i * 3;
    const ax: number = ua[ai]!;
    const ay: number = ua[ai + 1]!;
    const az: number = ua[ai + 2]!;
    for (let j: number = 0; j < 3; ++j) {
      const bj: number = j * 3;
      const bx: number = ub[bj]!;
      const by: number = ub[bj + 1]!;
      const bz: number = ub[bj + 2]!;
      if (testAxis(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx))
        return -1;
    }
  }

  return bestDt;
}

/**
 * Extract constant-velocity linear and angular `InterpMotion` kinematics from
 * two affine rigid world transforms, or null when scale changes, shear occurs,
 * handedness flips, or matrices are non-affine.
 */
function readRigidInterpKinematics(
  localBox: THREE.Box3,
  world0: THREE.Matrix4,
  world1: THREE.Matrix4,
): IRigidInterpKinematics | null {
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

  // Compute proper world-space relative rotation R = U1 * U0^T in SO(3).
  const r00: number = u1x0 * u0x0 + u1y0 * u0y0 + u1z0 * u0z0;
  const r01: number = u1x0 * u0x1 + u1y0 * u0y1 + u1z0 * u0z1;
  const r02: number = u1x0 * u0x2 + u1y0 * u0y2 + u1z0 * u0z2;
  const r10: number = u1x1 * u0x0 + u1y1 * u0y0 + u1z1 * u0z0;
  const r11: number = u1x1 * u0x1 + u1y1 * u0y1 + u1z1 * u0z1;
  const r12: number = u1x1 * u0x2 + u1y1 * u0y2 + u1z1 * u0z2;
  const r20: number = u1x2 * u0x0 + u1y2 * u0y0 + u1z2 * u0z0;
  const r21: number = u1x2 * u0x1 + u1y2 * u0y1 + u1z2 * u0z1;
  const r22: number = u1x2 * u0x2 + u1y2 * u0y2 + u1z2 * u0z2;

  const trace: number = r00 + r11 + r22;
  const cosTheta: number = Math.max(-1, Math.min(1, (trace - 1) * 0.5));
  const omega: number = Math.acos(cosTheta);

  let axisX: number = 1;
  let axisY: number = 0;
  let axisZ: number = 0;
  if (omega > 1e-10) {
    const sxAxis: number = r21 - r12;
    const syAxis: number = r02 - r20;
    const szAxis: number = r10 - r01;
    const sLen: number = Math.hypot(sxAxis, syAxis, szAxis);
    if (sLen > 1e-7) {
      axisX = sxAxis / sLen;
      axisY = syAxis / sLen;
      axisZ = szAxis / sLen;
    } else {
      // Half-turn (`omega` near `pi`): extract unit eigenvector of `(R + I)/2`.
      const d0: number = Math.max(0, (r00 + 1) * 0.5);
      const d1: number = Math.max(0, (r11 + 1) * 0.5);
      const d2: number = Math.max(0, (r22 + 1) * 0.5);
      if (d0 >= d1 && d0 >= d2 && d0 > 1e-12) {
        axisX = Math.sqrt(d0);
        axisY = (r01 + r10) / (4 * axisX);
        axisZ = (r02 + r20) / (4 * axisX);
      } else if (d1 >= d2 && d1 > 1e-12) {
        axisY = Math.sqrt(d1);
        axisX = (r01 + r10) / (4 * axisY);
        axisZ = (r12 + r21) / (4 * axisY);
      } else if (d2 > 1e-12) {
        axisZ = Math.sqrt(d2);
        axisX = (r02 + r20) / (4 * axisZ);
        axisY = (r12 + r21) / (4 * axisZ);
      }
      const norm: number = Math.hypot(axisX, axisY, axisZ);
      if (norm > 1e-12) {
        axisX /= norm;
        axisY /= norm;
        axisZ /= norm;
      }
    }
  }

  const lcx: number = 0.5 * (localBox.min.x + localBox.max.x);
  const lcy: number = 0.5 * (localBox.min.y + localBox.max.y);
  const lcz: number = 0.5 * (localBox.min.z + localBox.max.z);
  const sx: number = Math.max(sx0, sx1);
  const sy: number = Math.max(sy0, sy1);
  const sz: number = Math.max(sz0, sz1);
  const hx: number = sx * 0.5 * (localBox.max.x - localBox.min.x);
  const hy: number = sy * 0.5 * (localBox.max.y - localBox.min.y);
  const hz: number = sz * 0.5 * (localBox.max.z - localBox.min.z);

  const c0x: number = e0[0]! * lcx + e0[4]! * lcy + e0[8]! * lcz + e0[12]!;
  const c0y: number = e0[1]! * lcx + e0[5]! * lcy + e0[9]! * lcz + e0[13]!;
  const c0z: number = e0[2]! * lcx + e0[6]! * lcy + e0[10]! * lcz + e0[14]!;
  const c1x: number = e1[0]! * lcx + e1[4]! * lcy + e1[8]! * lcz + e1[12]!;
  const c1y: number = e1[1]! * lcx + e1[5]! * lcy + e1[9]! * lcz + e1[13]!;
  const c1z: number = e1[2]! * lcx + e1[6]! * lcy + e1[10]! * lcz + e1[14]!;

  return {
    c0x,
    c0y,
    c0z,
    vx: c1x - c0x,
    vy: c1y - c0y,
    vz: c1z - c0z,
    lcx,
    lcy,
    lcz,
    sx,
    sy,
    sz,
    hx,
    hy,
    hz,
    radius: Math.hypot(hx, hy, hz),
    omega,
    axisX,
    axisY,
    axisZ,
    wx: axisX * omega,
    wy: axisY * omega,
    wz: axisZ * omega,
    u0: [u0x0, u0x1, u0x2, u0y0, u0y1, u0y2, u0z0, u0z1, u0z2],
  };
}

/**
 * Whether two rigid snapshots share an identical relative placement at both
 * span endpoints (`M_A(t0)^-1 * M_B(t0) === M_A(t1)^-1 * M_B(t1)`).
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
  const inv: THREE.Matrix4 = new THREE.Matrix4().copy(worldA0).invert();
  const rel0: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(inv, worldB0);
  inv.copy(worldA1).invert();
  const rel1: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(inv, worldB1);
  const a: readonly number[] = rel0.elements;
  const b: readonly number[] = rel1.elements;
  for (let i: number = 0; i < 16; ++i) {
    const scale: number = Math.max(1, Math.abs(a[i]!), Math.abs(b[i]!));
    if (Math.abs(a[i]! - b[i]!) > 1e-5 * scale) return false;
  }
  return true;
}
