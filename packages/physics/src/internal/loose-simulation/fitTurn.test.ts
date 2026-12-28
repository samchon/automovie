import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fitTurn } from "./fitTurn";
import { layAttitudes } from "./layAttitudes";
import { turnAbout } from "./turnAbout";
import { turnVectorBy } from "./turnVectorBy";

const ROTATION_LIMIT_DEG: number = 0.5;

/** Shortest orientation error between two unit quaternions, in degrees. */
function shortestAngleDeg(a: readonly number[], b: readonly number[]): number {
  const dot: number = Math.min(
    1,
    Math.abs(a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]! + a[3]! * b[3]!),
  );
  return Math3.degrees(2 * Math3.acos(dot));
}

const passesRotationPolicy = (deg: number): boolean => deg <= ROTATION_LIMIT_DEG;

/** Cross-covariance columns `S[col][row] = Σ (to_row - now_row) * (from_col - then_col)`. */
function covariance(from: Float64Array, to: Float64Array): readonly (readonly [number, number, number])[] {
  const count: number = from.length / 3;
  const then: [number, number, number] = [0, 0, 0];
  const now: [number, number, number] = [0, 0, 0];
  for (let p: number = 0; p < count; ++p)
    for (let a: number = 0; a < 3; ++a) {
      then[a] += from[3 * p + a]! / count;
      now[a] += to[3 * p + a]! / count;
    }
  const s: [[number, number, number], [number, number, number], [number, number, number]] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let p: number = 0; p < count; ++p)
    for (let c: number = 0; c < 3; ++c)
      for (let r: number = 0; r < 3; ++r)
        s[c]![r] += (to[3 * p + r]! - now[r]!) * (from[3 * p + c]! - then[c]!);
  return s;
}

/** Trace `tr(R(q) S^T)` and skew residual norm `|skew(R(q) S^T)|` for optimality verification. */
function measureOptimality(
  q: readonly number[],
  s: readonly (readonly [number, number, number])[],
): { readonly trace: number; readonly skewNorm: number; readonly scale: number } {
  const r0 = turnVectorBy(q, [1, 0, 0]);
  const r1 = turnVectorBy(q, [0, 1, 0]);
  const r2 = turnVectorBy(q, [0, 0, 1]);
  const m = [
    [r0[0]! * s[0]![0] + r1[0]! * s[1]![0] + r2[0]! * s[2]![0], r0[0]! * s[0]![1] + r1[0]! * s[1]![1] + r2[0]! * s[2]![1], r0[0]! * s[0]![2] + r1[0]! * s[1]![2] + r2[0]! * s[2]![2]],
    [r0[1]! * s[0]![0] + r1[1]! * s[1]![0] + r2[1]! * s[2]![0], r0[1]! * s[0]![1] + r1[1]! * s[1]![1] + r2[1]! * s[2]![1], r0[1]! * s[0]![2] + r1[1]! * s[1]![2] + r2[1]! * s[2]![2]],
    [r0[2]! * s[0]![0] + r1[2]! * s[1]![0] + r2[2]! * s[2]![0], r0[2]! * s[0]![1] + r1[2]! * s[1]![1] + r2[2]! * s[2]![1], r0[2]! * s[0]![2] + r1[2]! * s[1]![2] + r2[2]! * s[2]![2]],
  ] as const;
  const mx: number = m[1][2] - m[2][1];
  const my: number = m[2][0] - m[0][2];
  const mz: number = m[0][1] - m[1][0];
  let scale: number = 0;
  for (let i: number = 0; i < 3; ++i)
    for (let j: number = 0; j < 3; ++j)
      scale += Math.abs(m[i]![j]!);
  return {
    trace: m[0][0] + m[1][1] + m[2][2],
    skewNorm: Math.sqrt(mx * mx + my * my + mz * mz),
    scale,
  };
}

/**
 * Fully independent exact global polar-rotation reference via Horn (1987) 4x4 symmetric
 * Davenport K-matrix maximum eigenvector (Jacobi eigendecomposition, zero calls to `fitTurn`).
 */
function referenceHornTurn(
  from: Float64Array,
  to: Float64Array,
): readonly [number, number, number, number] {
  // B_{ab} = Σ (from_a - then_a) * (to_b - now_b) = S[a][b].
  // Maximize q^T K q for quaternion [x, y, z, w] where R(q) maximizes Σ (R(q) f_i) . t_i.
  const s = covariance(from, to);
  const sxx = s[0]![0];
  const sxy = s[0]![1];
  const sxz = s[0]![2];
  const syx = s[1]![0];
  const syy = s[1]![1];
  const syz = s[1]![2];
  const szx = s[2]![0];
  const szy = s[2]![1];
  const szz = s[2]![2];
  // Symmetric 4x4 Davenport K-matrix in [x, y, z, w] ordering:
  const k: number[][] = [
    [sxx - syy - szz, sxy + syx, szx + sxz, syz - szy],
    [sxy + syx, -sxx + syy - szz, syz + szy, szx - sxz],
    [szx + sxz, syz + szy, -sxx - syy + szz, sxy - syx],
    [syz - szy, szx - sxz, sxy - syx, sxx + syy + szz],
  ];
  const v: number[][] = [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1],
  ];
  for (let sweep: number = 0; sweep < 50; ++sweep) {
    let maxOff: number = 0;
    for (let p: number = 0; p < 4; ++p)
      for (let q: number = p + 1; q < 4; ++q) {
        const apq: number = k[p]![q]!;
        if (Math.abs(apq) > maxOff) maxOff = Math.abs(apq);
        if (Math.abs(apq) <= 1e-15) continue;
        const tau: number = (k[q]![q]! - k[p]![p]!) / (2 * apq);
        const t: number = (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
        const c: number = 1 / Math.sqrt(1 + t * t);
        const sn: number = t * c;
        const app: number = k[p]![p]!;
        const aqq: number = k[q]![q]!;
        k[p]![p] = app - t * apq;
        k[q]![q] = aqq + t * apq;
        k[p]![q] = 0;
        k[q]![p] = 0;
        for (let r: number = 0; r < 4; ++r) {
          if (r !== p && r !== q) {
            const arp: number = k[r]![p]!;
            const arq: number = k[r]![q]!;
            k[r]![p] = c * arp - sn * arq;
            k[p]![r] = k[r]![p]!;
            k[r]![q] = sn * arp + c * arq;
            k[q]![r] = k[r]![q]!;
          }
          const vrp: number = v[r]![p]!;
          const vrq: number = v[r]![q]!;
          v[r]![p] = c * vrp - sn * vrq;
          v[r]![q] = sn * vrp + c * vrq;
        }
      }
    if (maxOff <= 1e-15) break;
  }
  let best: number = 0;
  for (let i: number = 1; i < 4; ++i)
    if (k[i]![i]! > k[best]![best]!) best = i;
  const q: [number, number, number, number] = [v[0]![best]!, v[1]![best]!, v[2]![best]!, v[3]![best]!];
  const len: number = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
}

describe("fitTurn SO(3) Newton rotation extraction under <= 0.5 deg policy", (): void => {
  test("escapes exact and near half-turn saddle points including composed layAttitudes path", (): void => {
    const id = [0, 0, 0, 1] as const;

    // 1. Exact half-turn counterexample: rest ordered +X,-X,+Y,-Y,+Z,-Z, target rotated 180 deg around X.
    //    First edge (+X -> -X) is unchanged, so identity seed yields diagonal saddle covariance diag(2, -2, -2) with zero skew.
    const restAxes = Float64Array.of(
      1, 0, 0,
      -1, 0, 0,
      0, 1, 0,
      0, -1, 0,
      0, 0, 1,
      0, 0, -1,
    );
    const halfTurnX = [1, 0, 0, 0] as const;
    const targetHalfX = Float64Array.of(
      1, 0, 0,
      -1, 0, 0,
      0, -1, 0,
      0, 1, 0,
      0, 0, -1,
      0, 0, 1,
    );
    let halfCalls: number = 0;
    const foundHalfX = fitTurn(restAxes, targetHalfX, id, (x, y, z) => {
      ++halfCalls;
      return turnAbout(x, y, z);
    });
    const refHalfX = referenceHornTurn(restAxes, targetHalfX);
    assert.ok(shortestAngleDeg(refHalfX, halfTurnX) <= 1e-12);
    assert.ok(
      passesRotationPolicy(shortestAngleDeg(foundHalfX, halfTurnX)),
      `exact half-turn X missed: err=${shortestAngleDeg(foundHalfX, halfTurnX)} deg`,
    );
    const optHalfX = measureOptimality(foundHalfX, covariance(restAxes, targetHalfX));
    assert.ok(Math.abs(optHalfX.trace - 6) <= 1e-12, `expected global max trace 6, got ${optHalfX.trace}`);
    assert.equal(halfCalls, 0, "exact saddle flip requires 0 trig stepTurn calls");

    // 2. Near half-turns (179.9, 179, 175, 150 deg) around cardinal and tilted axes on isotropic & 30:1 anisotropic shapes.
    const tilted = [0.3, 0.8, Math.sqrt(1 - 0.09 - 0.64)] as const;
    for (const aspect of [1, 15, 30]) {
      const from = Float64Array.from(
        Array.from({ length: 10 }, (_, i) => {
          const t: number = i / 9 - 0.5;
          return [t * aspect, Math3.sin(i * 1.7) * 0.5, Math3.cos(i * 2.3) * 0.5];
        }).flat(),
      );
      for (const axis of [[1, 0, 0], [0, 1, 0], [0, 0, 1], tilted] as const)
        for (const deg of [150, 175, 179, 179.9, 180]) {
          const rad: number = Math3.radians(deg);
          const qTrue = turnAbout(axis[0] * rad, axis[1] * rad, axis[2] * rad);
          const to = new Float64Array(from.length);
          for (let i: number = 0; i < from.length; i += 3) {
            const r = turnVectorBy(qTrue, [from[i]!, from[i + 1]!, from[i + 2]!]);
            to[i] = r[0]!;
            to[i + 1] = r[1]!;
            to[i + 2] = r[2]!;
          }
          let calls: number = 0;
          const found = fitTurn(from, to, id, (x, y, z) => {
            ++calls;
            return turnAbout(x, y, z);
          });
          const err: number = shortestAngleDeg(found, qTrue);
          assert.ok(
            passesRotationPolicy(err),
            `near-half-turn aspect=${aspect} axis=[${axis.join(",")}] deg=${deg}: err=${err} deg > 0.5`,
          );
          assert.ok(calls <= 12, `near-half-turn aspect=${aspect} deg=${deg} took ${calls} calls`);
        }
    }

    // 3. Composed path via layAttitudes: unclamped curled cord whose first edge (+X -> -X) is invariant
    //    under a 180 deg half-turn around X, so layAttitudes.ts:46 seeds identity into fitTurn.
    const cordBases = Float64Array.of(
      0, 0, 0,
      1, 0, 0,
      1, 1, 0,
      1, 1, 1,
    );
    const cordPlaces = Float64Array.of(
      0, 0, 0,
      1, 0, 0,
      1, -1, 0,
      1, -1, -1,
    );
    const attitudes = layAttitudes(
      {
        cords: [{ first: 0, count: 4, start: 0, pieces: 3 } as never],
        curls: [{ pieces: [0, 1, 2] } as never],
        pieces: Uint32Array.of(0, 1, 1, 2, 2, 3),
      },
      cordBases,
      cordPlaces,
      new Map(),
    );
    for (let piece: number = 0; piece < 3; ++piece) {
      const q = [attitudes[4 * piece]!, attitudes[4 * piece + 1]!, attitudes[4 * piece + 2]!, attitudes[4 * piece + 3]!];
      const err: number = shortestAngleDeg(q, halfTurnX);
      assert.ok(
        passesRotationPolicy(err),
        `composed layAttitudes piece ${piece} missed 180 deg half-turn X: err=${err} deg`,
      );
    }
  });

  test("passes shortest orientation error <= 0.5 deg with discriminating controls, independent Horn reference, zero-rotation handling, reduced rounds, and nonzero approximation", (): void => {
    // Discriminating boundary controls (below, at inclusive 0.5 deg, above 0.5 deg).
    const id = [0, 0, 0, 1] as const;
    assert.equal(passesRotationPolicy(shortestAngleDeg(id, turnAbout(Math3.radians(0.49), 0, 0))), true);
    assert.equal(passesRotationPolicy(shortestAngleDeg(id, turnAbout(Math3.radians(0.5), 0, 0))), true);
    assert.equal(passesRotationPolicy(shortestAngleDeg(id, turnAbout(Math3.radians(0.51), 0, 0))), false);
    // Shortest orientation distance treats q and -q as identical (0 deg, not 360 deg).
    assert.equal(shortestAngleDeg(id, [0, 0, 0, -1]), 0);

    const buildCloud = (aspect: number): Float64Array => {
      const pts: number[] = [];
      for (let i: number = 0; i < 10; ++i) {
        const t: number = i / 9 - 0.5;
        pts.push(t * aspect, Math3.sin(i * 1.7) * 0.5, Math3.cos(i * 2.3) * 0.5);
      }
      return Float64Array.from(pts);
    };

    // Zero-rotation explicit control: identical clouds exit immediately with 0 calls and 0 deg error.
    const unitCloud = buildCloud(1);
    let zeroCalls: number = 0;
    const zeroFound = fitTurn(unitCloud, unitCloud, id, (x, y, z) => {
      ++zeroCalls;
      return turnAbout(x, y, z);
    });
    assert.equal(zeroCalls, 0);
    assert.equal(shortestAngleDeg(zeroFound, id), 0);

    // Rigid and sheared point clouds across isotropic and highly anisotropic shapes (aspect 1..30).
    let maxRigidErr: number = 0;
    let maxShearedErr: number = 0;
    let sawNonzeroApprox: boolean = false;
    const axis = [0.3, 0.8, Math.sqrt(1 - 0.09 - 0.64)] as const;
    for (const aspect of [1, 5, 15, 30]) {
      const from = buildCloud(aspect);
      for (const deg of [5, 25, 60, 85, 90]) {
        const rad: number = Math3.radians(deg);
        const qTrue = turnAbout(axis[0] * rad, axis[1] * rad, axis[2] * rad);
        const to = new Float64Array(from.length);
        for (let i: number = 0; i < from.length; i += 3) {
          const r = turnVectorBy(qTrue, [from[i]!, from[i + 1]!, from[i + 2]!]);
          to[i] = r[0]!;
          to[i + 1] = r[1]!;
          to[i + 2] = r[2]!;
        }
        let calls: number = 0;
        const found = fitTurn(from, to, id, (x, y, z) => {
          ++calls;
          return turnAbout(x, y, z);
        });
        const err: number = shortestAngleDeg(found, qTrue);
        if (err > maxRigidErr) maxRigidErr = err;
        assert.ok(passesRotationPolicy(err), `rigid aspect=${aspect} deg=${deg}: err=${err} deg > 0.5`);
        // Work bound: SO(3) Newton finishes in <= 12 rounds across all aspects (old Müller hit 20..64 rounds and missed at aspect>=15).
        assert.ok(calls <= 12, `aspect=${aspect} deg=${deg} took ${calls} rounds (expected <= 12)`);
        if (aspect === 1 && deg === 90) assert.ok(calls <= 6, `isotropic 90 deg took ${calls} rounds (old Müller took 20)`);
        if (aspect === 5 && deg === 90) assert.ok(calls <= 6, `aspect=5 90 deg took ${calls} rounds (old Müller took 64)`);
      }

      // Sheared/deformed cloud compared against fully independent Horn 4x4 Davenport K-matrix optimum.
      const rad60: number = Math3.radians(60);
      const q60 = turnAbout(axis[0] * rad60, axis[1] * rad60, axis[2] * rad60);
      const sheared = new Float64Array(from.length);
      for (let i: number = 0; i < from.length; i += 3) {
        const px: number = from[i]! + 0.25 * from[i + 1]!;
        const py: number = from[i + 1]! * 1.05;
        const pz: number = from[i + 2]!;
        const r = turnVectorBy(q60, [px, py, pz]);
        sheared[i] = r[0]!;
        sheared[i + 1] = r[1]!;
        sheared[i + 2] = r[2]!;
      }
      const cov = covariance(from, sheared);
      const refQ = referenceHornTurn(from, sheared);
      const refOpt = measureOptimality(refQ, cov);
      assert.ok(refOpt.skewNorm <= 1e-11 * refOpt.scale, `independent Horn ref skew ${refOpt.skewNorm} too large`);
      let shearCalls: number = 0;
      const foundShear = fitTurn(from, sheared, id, (x, y, z) => {
        ++shearCalls;
        return turnAbout(x, y, z);
      });
      const foundOpt = measureOptimality(foundShear, cov);
      assert.ok(foundOpt.trace >= refOpt.trace * (1 - 1e-4), "found trace must match global maximum");
      const shearErr: number = shortestAngleDeg(foundShear, refQ);
      if (shearErr > maxShearedErr) maxShearedErr = shearErr;
      if (shearErr > 1e-6) sawNonzeroApprox = true;
      assert.ok(passesRotationPolicy(shearErr), `sheared aspect=${aspect}: err=${shearErr} deg > 0.5`);
      assert.ok(shearCalls <= 8, `sheared aspect=${aspect} took ${shearCalls} rounds (expected <= 8)`);
    }
    assert.ok(maxRigidErr <= ROTATION_LIMIT_DEG);
    assert.ok(maxShearedErr <= ROTATION_LIMIT_DEG);
    assert.equal(sawNonzeroApprox, true, "expected nonzero approximation error (> 1e-6 deg) confirming early 0.5 deg stop");
  });
});
