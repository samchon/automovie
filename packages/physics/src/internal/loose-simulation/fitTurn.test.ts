import { qclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometryTolerance } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fitTurn } from "./fitTurn";
import { layAttitudes } from "./layAttitudes";
import { multiplyTurns } from "./multiplyTurns";
import { readPrincipal } from "./readPrincipal";
import { turnAbout } from "./turnAbout";
import { turnVectorBy } from "./turnVectorBy";

const ROTATION_LIMIT_DEG: number = AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;

function toQuatObj(q: readonly number[]): { readonly x: number; readonly y: number; readonly z: number; readonly w: number } {
  return { x: q[0]!, y: q[1]!, z: q[2]!, w: q[3]! };
}

/** Shortest orientation error between two unit quaternions, in degrees. */
function shortestAngleDeg(a: readonly number[], b: readonly number[]): number {
  const dot: number = Math.min(
    1,
    Math.abs(a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]! + a[3]! * b[3]!),
  );
  return AutoMovieGeometryMath.degrees(2 * AutoMovieGeometryMath.acos(dot));
}

/** Rotate every point in a flat 3N cloud by quaternion `q` and optionally shift by `offset`. */
function rotateCloud(
  from: Float64Array,
  q: readonly number[],
  offset: readonly [number, number, number] = [0, 0, 0],
): Float64Array {
  const out: Float64Array = new Float64Array(from.length);
  for (let i: number = 0; i < from.length; i += 3) {
    const r = turnVectorBy(q, [from[i]!, from[i + 1]!, from[i + 2]!]);
    out[i] = r[0]! + offset[0];
    out[i + 1] = r[1]! + offset[1];
    out[i + 2] = r[2]! + offset[2];
  }
  return out;
}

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
 * Davenport K-matrix maximum eigenvector (scale-normalized Jacobi eigendecomposition,
 * zero calls to `fitTurn`).
 */
function referenceHornTurn(
  from: Float64Array,
  to: Float64Array,
): readonly [number, number, number, number] {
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
  let kScale: number = 0;
  for (let p: number = 0; p < 4; ++p)
    for (let q: number = 0; q < 4; ++q)
      if (Math.abs(k[p]![q]!) > kScale) kScale = Math.abs(k[p]![q]!);
  if (kScale === 0) return [0, 0, 0, 1];
  const cutoff: number = 1e-15 * kScale;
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
        if (Math.abs(apq) <= cutoff) continue;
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
    if (maxOff <= cutoff) break;
  }
  let best: number = 0;
  for (let i: number = 1; i < 4; ++i)
    if (k[i]![i]! > k[best]![best]!) best = i;
  const q: [number, number, number, number] = [v[0]![best]!, v[1]![best]!, v[2]![best]!, v[3]![best]!];
  const len: number = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
}

/** Matched pre-optimization Müller scalar-damped control (64 rounds, 2^-30 stop) for same-input work comparisons. */
function oldMullerFitTurn(
  from: Float64Array,
  to: Float64Array,
  turn: readonly number[],
): { readonly turn: readonly number[]; readonly rounds: number } {
  const s = covariance(from, to);
  let found: readonly number[] = turn;
  let rounds: number = 0;
  const fits: number = 1 / 1_073_741_824;
  for (let round: number = 0; round < 64; ++round) {
    const r0 = turnVectorBy(found, [1, 0, 0]);
    const r1 = turnVectorBy(found, [0, 1, 0]);
    const r2 = turnVectorBy(found, [0, 0, 1]);
    const m00: number = r0[0]! * s[0]![0] + r1[0]! * s[1]![0] + r2[0]! * s[2]![0];
    const m01: number = r0[0]! * s[0]![1] + r1[0]! * s[1]![1] + r2[0]! * s[2]![1];
    const m02: number = r0[0]! * s[0]![2] + r1[0]! * s[1]![2] + r2[0]! * s[2]![2];
    const m10: number = r0[1]! * s[0]![0] + r1[1]! * s[1]![0] + r2[1]! * s[2]![0];
    const m11: number = r0[1]! * s[0]![1] + r1[1]! * s[1]![1] + r2[1]! * s[2]![1];
    const m12: number = r0[1]! * s[0]![2] + r1[1]! * s[1]![2] + r2[1]! * s[2]![2];
    const m20: number = r0[2]! * s[0]![0] + r1[2]! * s[1]![0] + r2[2]! * s[2]![0];
    const m21: number = r0[2]! * s[0]![1] + r1[2]! * s[1]![1] + r2[2]! * s[2]![1];
    const m22: number = r0[2]! * s[0]![2] + r1[2]! * s[1]![2] + r2[2]! * s[2]![2];
    const mx: number = m12 - m21;
    const my: number = m20 - m02;
    const mz: number = m01 - m10;
    const size: number = Math.abs(m00 + m11 + m22) + 1e-9;
    const sx: number = mx / size;
    const sy: number = my / size;
    const sz: number = mz / size;
    ++rounds;
    found = multiplyTurns(turnAbout(sx, sy, sz), found);
    if (sx * sx + sy * sy + sz * sz <= fits * fits) break;
  }
  return { turn: found, rounds };
}

/** Count both `stepTurn` and `readPrincipal` work performed inside `fitTurn`. */
function fitTurnCounted(
  from: Float64Array,
  to: Float64Array,
  turn: readonly number[],
): { readonly turn: readonly number[]; readonly stepCalls: number; readonly axesCalls: number; readonly totalOps: number } {
  let stepCalls: number = 0;
  let axesCalls: number = 0;
  const out = fitTurn(
    from,
    to,
    turn,
    (x, y, z) => {
      ++stepCalls;
      return turnAbout(x, y, z);
    },
    (given) => {
      ++axesCalls;
      return readPrincipal(given);
    },
  );
  return { turn: out, stepCalls, axesCalls, totalOps: stepCalls + axesCalls };
}

describe("fitTurn SO(3) Newton rotation extraction under <= 0.5 deg policy", (): void => {
  test("escapes exact, thin full-rank (eps = 2^-22), and near half-turn saddles including composed layAttitudes path", (): void => {
    const id = [0, 0, 0, 1] as const;
    const halfTurnX = [1, 0, 0, 0] as const;

    // 1. Exact half-turn counterexample: rest ordered +X,-X,+Y,-Y,+Z,-Z, target rotated 180 deg around X.
    const restAxes = Float64Array.of(
      1, 0, 0,
      -1, 0, 0,
      0, 1, 0,
      0, -1, 0,
      0, 0, 1,
      0, 0, -1,
    );
    const targetHalfX = rotateCloud(restAxes, halfTurnX);
    const halfRes = fitTurnCounted(restAxes, targetHalfX, id);
    const refHalfX = referenceHornTurn(restAxes, targetHalfX);
    assert.ok(qclose(toQuatObj(refHalfX), toQuatObj(halfTurnX), 1e-12));
    assert.ok(
      AutoMovieGeometryTolerance.withinRotation(toQuatObj(halfRes.turn), toQuatObj(halfTurnX)),
      `exact half-turn X missed: err=${shortestAngleDeg(halfRes.turn, halfTurnX)} deg`,
    );
    const optHalfX = measureOptimality(halfRes.turn, covariance(restAxes, targetHalfX));
    assert.ok(Math.abs(optHalfX.trace - 6) <= 1e-12, `expected global max trace 6, got ${optHalfX.trace}`);
    assert.equal(halfRes.stepCalls, 0);
    assert.equal(halfRes.axesCalls, 1, "exact saddle flip uses 1 eigensolve and 0 trig steps");

    // 2. Full-rank thin shape counterexample: ±X, ±εY, ±εZ with ε = 2^-22, target X half-turn, identity seed.
    //    M = diag(2, -2ε², -2ε²), H_min = -4ε² ≈ -2.27e-13: must escape the 180 deg saddle across scales and translations.
    const eps: number = 1 / 4_194_304;
    const thinBase = Float64Array.of(
      1, 0, 0,
      -1, 0, 0,
      0, eps, 0,
      0, -eps, 0,
      0, 0, eps,
      0, 0, -eps,
    );
    for (const scale of [1e-4, 1, 1e4]) {
      const scaledFrom = Float64Array.from(thinBase, (v) => v * scale);
      const scaledTo = rotateCloud(scaledFrom, halfTurnX, [1000, -500, 250]);
      const thinRes = fitTurnCounted(scaledFrom, scaledTo, id);
      const thinRef = referenceHornTurn(scaledFrom, scaledTo);
      assert.ok(qclose(toQuatObj(thinRef), toQuatObj(halfTurnX), 1e-10), `Horn ref failed at scale=${scale}`);
      assert.ok(
        AutoMovieGeometryTolerance.withinRotation(toQuatObj(thinRes.turn), toQuatObj(halfTurnX)),
        `thin ε=2^-22 half-turn scale=${scale} missed: err=${shortestAngleDeg(thinRes.turn, halfTurnX)} deg`,
      );
      assert.equal(thinRes.stepCalls, 0);
      assert.equal(thinRes.axesCalls, 1);
    }

    // Tilted full-rank thin shape (general rotation Q applied before the 180 deg flip about Q e_x).
    const qTilt = turnAbout(0.7, -0.5, 0.9);
    const tiltedThinFrom = rotateCloud(thinBase, qTilt);
    const tiltAxis = turnVectorBy(qTilt, [1, 0, 0]);
    const qHalfTilt = [tiltAxis[0]!, tiltAxis[1]!, tiltAxis[2]!, 0] as const;
    const tiltedThinTo = rotateCloud(tiltedThinFrom, qHalfTilt);
    const tiltedThinRes = fitTurnCounted(tiltedThinFrom, tiltedThinTo, id);
    assert.ok(
      AutoMovieGeometryTolerance.withinRotation(toQuatObj(tiltedThinRes.turn), toQuatObj(qHalfTilt)),
      `tilted thin ε=2^-22 half-turn missed: err=${shortestAngleDeg(tiltedThinRes.turn, qHalfTilt)} deg`,
    );
    assert.ok(tiltedThinRes.totalOps <= 4, `tilted thin took ${tiltedThinRes.totalOps} total ops`);

    // 3. Composed layAttitudes path on BOTH normal and thin (ε = 2^-22) curled cords with invariant first edge (+X).
    for (const side of [1, eps]) {
      const cordBases = Float64Array.of(
        0, 0, 0,
        1, 0, 0,
        1, side, 0,
        1, side, side,
      );
      const cordPlaces = Float64Array.of(
        0, 0, 0,
        1, 0, 0,
        1, -side, 0,
        1, -side, -side,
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
        assert.ok(
          AutoMovieGeometryTolerance.withinRotation(toQuatObj(q), toQuatObj(halfTurnX)),
          `composed layAttitudes side=${side} piece ${piece} missed 180 deg half-turn X: err=${shortestAngleDeg(q, halfTurnX)} deg`,
        );
      }
    }

    // 4. Near half-turns (150..180 deg) around cardinal and tilted axes on isotropic & 30:1 anisotropic shapes.
    const tilted = [0.3, 0.8, Math.sqrt(1 - 0.09 - 0.64)] as const;
    for (const aspect of [1, 15, 30]) {
      const from = Float64Array.from(
        Array.from({ length: 10 }, (_, i) => {
          const t: number = i / 9 - 0.5;
          return [t * aspect, AutoMovieGeometryMath.sin(i * 1.7) * 0.5, AutoMovieGeometryMath.cos(i * 2.3) * 0.5];
        }).flat(),
      );
      for (const axis of [[1, 0, 0], [0, 1, 0], [0, 0, 1], tilted] as const)
        for (const deg of [150, 175, 179, 179.9, 180]) {
          const rad: number = AutoMovieGeometryMath.radians(deg);
          const qTrue = turnAbout(axis[0] * rad, axis[1] * rad, axis[2] * rad);
          const to = rotateCloud(from, qTrue);
          const res = fitTurnCounted(from, to, id);
          assert.ok(
            AutoMovieGeometryTolerance.withinRotation(toQuatObj(res.turn), toQuatObj(qTrue)),
            `near-half-turn aspect=${aspect} axis=[${axis.join(",")}] deg=${deg}: err=${shortestAngleDeg(res.turn, qTrue)} deg > 0.5`,
          );
          assert.ok(res.totalOps <= 14, `near-half-turn aspect=${aspect} deg=${deg} took ${res.totalOps} total ops`);
        }
    }
  });

  test("distinguishes true rank loss, zero/empty/unchanged clouds, and scaling/translation invariance", (): void => {
    const id = [0, 0, 0, 1] as const;

    // 1. True rank-1 collinear (±X): aligned stays optimal with 0 steps; reversed (-X) aligns +X -> -X.
    const collinear = Float64Array.of(1, 0, 0, -1, 0, 0);
    const colAligned = fitTurnCounted(collinear, collinear, id);
    assert.equal(colAligned.stepCalls, 0);
    assert.equal(colAligned.axesCalls, 1);
    const colImage = turnVectorBy(colAligned.turn, [1, 0, 0]);
    assert.ok(Math.abs(colImage[0]! - 1) <= 1e-12 && Math.abs(colImage[1]!) <= 1e-12 && Math.abs(colImage[2]!) <= 1e-12);

    const colReversed = Float64Array.of(-1, 0, 0, 1, 0, 0);
    const colFlip = fitTurnCounted(collinear, colReversed, id);
    const flippedX = turnVectorBy(colFlip.turn, [1, 0, 0]);
    assert.ok(Math.abs(flippedX[0]! + 1) <= 1e-12 && Math.abs(flippedX[1]!) <= 1e-12 && Math.abs(flippedX[2]!) <= 1e-12);
    assert.equal(colFlip.stepCalls, 0);
    assert.equal(colFlip.axesCalls, 2);

    // 2. True rank-2 planar (±X, ±Y): aligned is strictly SPD (0 steps, 0 eigensolves); X half-turn flips cleanly.
    const planar = Float64Array.of(1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0);
    const planarSame = fitTurnCounted(planar, planar, id);
    assert.equal(planarSame.totalOps, 0);
    assert.ok(qclose(toQuatObj(planarSame.turn), toQuatObj(id), 1e-12));

    const planarHalfX = fitTurnCounted(planar, rotateCloud(planar, [1, 0, 0, 0]), id);
    assert.ok(qclose(toQuatObj(planarHalfX.turn), toQuatObj([1, 0, 0, 0]), 1e-12));
    assert.equal(planarHalfX.stepCalls, 0);
    assert.equal(planarHalfX.axesCalls, 1);

    // 3. Zero-extent coincident cloud and empty cloud preserve seed with 0 work.
    const coincident = Float64Array.of(5, -3, 2, 5, -3, 2, 5, -3, 2);
    const seed = turnAbout(0.2, -0.3, 0.4);
    const zeroRes = fitTurnCounted(coincident, coincident, seed);
    assert.equal(zeroRes.totalOps, 0);
    assert.ok(qclose(toQuatObj(zeroRes.turn), toQuatObj(seed), 1e-12));

    const emptyRes = fitTurnCounted(new Float64Array(0), new Float64Array(0), seed);
    assert.equal(emptyRes.totalOps, 0);
    assert.ok(qclose(toQuatObj(emptyRes.turn), toQuatObj(seed), 1e-12));

    // 4. Scale and translation invariance on a sheared 3D cloud (with normalized Horn reference).
    const base = Float64Array.of(
      1, 0.2, -0.3,
      -0.8, 1.1, 0.4,
      0.3, -0.9, 1.2,
      -0.5, -0.4, -1.1,
    );
    const qTrue = turnAbout(0.4, -0.7, 0.5);
    const baseSheared = new Float64Array(base.length);
    for (let i: number = 0; i < base.length; i += 3) {
      const r = turnVectorBy(qTrue, [base[i]! + 0.15 * base[i + 1]!, base[i + 1]! * 1.08, base[i + 2]!]);
      baseSheared[i] = r[0]!;
      baseSheared[i + 1] = r[1]!;
      baseSheared[i + 2] = r[2]!;
    }
    const unitRef = referenceHornTurn(base, baseSheared);
    for (const scale of [1e-4, 1, 1e4]) {
      const f = Float64Array.from(base, (v, idx) => v * scale + (idx % 3 === 0 ? 100 : -200) * scale);
      const t = Float64Array.from(baseSheared, (v, idx) => v * scale + (idx % 3 === 1 ? 500 : -300) * scale);
      const refScaled = referenceHornTurn(f, t);
      const refOpt = measureOptimality(refScaled, covariance(f, t));
      assert.ok(refOpt.skewNorm <= 1e-11 * refOpt.scale, `normalized Horn skew ${refOpt.skewNorm} at scale=${scale}`);
      assert.ok(qclose(toQuatObj(refScaled), toQuatObj(unitRef), 1e-10));
      const res = fitTurnCounted(f, t, id);
      assert.ok(
        AutoMovieGeometryTolerance.withinRotation(toQuatObj(res.turn), toQuatObj(refScaled)),
        `scale=${scale} err=${shortestAngleDeg(res.turn, refScaled)} deg`,
      );
    }
  });

  test("passes measured pose orientation controls below/at/above 0.5 deg and proves reduced total work vs matched old Müller control", (): void => {
    const id = [0, 0, 0, 1] as const;
    const buildCloud = (aspect: number): Float64Array => {
      const pts: number[] = [];
      for (let i: number = 0; i < 10; ++i) {
        const t: number = i / 9 - 0.5;
        pts.push(t * aspect, AutoMovieGeometryMath.sin(i * 1.7) * 0.5, AutoMovieGeometryMath.cos(i * 2.3) * 0.5);
      }
      return Float64Array.from(pts);
    };

    // Real measured pose boundary controls below (0.49 deg), at inclusive (0.50 deg), and above (0.51 deg)
    // using shared `AutoMovieGeometryTolerance.withinRotation`, plus q / -q sign equivalence and translation invariance.
    const unitCloud = buildCloud(1);
    const refPoseQ = turnAbout(0.3, -0.4, 0.2);
    const refCloud = rotateCloud(unitCloud, refPoseQ, [20, -15, 8]);
    const refFit = referenceHornTurn(unitCloud, refCloud);
    assert.ok(qclose(toQuatObj(refFit), toQuatObj([-refFit[0], -refFit[1], -refFit[2], -refFit[3]]), 1e-14));
    for (const [deltaDeg, shouldPass] of [[0.49, true], [0.51, false]] as const) {
      const perturbedQ = multiplyTurns(turnAbout(AutoMovieGeometryMath.radians(deltaDeg), 0, 0), refPoseQ);
      const perturbedCloud = rotateCloud(unitCloud, perturbedQ, [-40, 12, 30]);
      const measured = referenceHornTurn(unitCloud, perturbedCloud);
      assert.equal(
        AutoMovieGeometryTolerance.withinRotation(toQuatObj(measured), toQuatObj(refFit)),
        shouldPass,
        `measured pose offset ${deltaDeg} deg expected pass=${shouldPass}`,
      );
    }
    // Exact inclusive 0.50 deg boundary control (using exact half-angle sin/cos matching AutoMovieGeometryTolerance).
    const baseAt30 = { x: AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(15)), y: 0, z: 0, w: AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(15)) };
    const exactAt305 = { x: AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(15.25)), y: 0, z: 0, w: AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(15.25)) };
    assert.equal(AutoMovieGeometryTolerance.withinRotation(exactAt305, baseAt30), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation({ x: -exactAt305.x, y: 0, z: 0, w: -exactAt305.w }, baseAt30), true);

    // Zero-rotation explicit control: identical clouds exit immediately with 0 total ops and 0 deg error.
    const zeroRes = fitTurnCounted(unitCloud, unitCloud, id);
    assert.equal(zeroRes.totalOps, 0);
    assert.ok(qclose(toQuatObj(zeroRes.turn), toQuatObj(id), 1e-12));

    // Rigid and sheared point clouds across isotropic and highly anisotropic shapes (aspect 1..30)
    // with matched same-input old Müller work comparisons.
    let maxRigidErr: number = 0;
    let maxShearedErr: number = 0;
    let sawNonzeroApprox: boolean = false;
    const axis = [0.3, 0.8, Math.sqrt(1 - 0.09 - 0.64)] as const;
    for (const aspect of [1, 5, 15, 30]) {
      const from = buildCloud(aspect);
      for (const deg of [5, 25, 60, 85, 90]) {
        const rad: number = AutoMovieGeometryMath.radians(deg);
        const qTrue = turnAbout(axis[0] * rad, axis[1] * rad, axis[2] * rad);
        const to = rotateCloud(from, qTrue);
        const res = fitTurnCounted(from, to, id);
        const err: number = shortestAngleDeg(res.turn, qTrue);
        if (err > maxRigidErr) maxRigidErr = err;
        assert.ok(
          AutoMovieGeometryTolerance.withinRotation(toQuatObj(res.turn), toQuatObj(qTrue)),
          `rigid aspect=${aspect} deg=${deg}: err=${err} deg > 0.5`,
        );
        assert.ok(res.totalOps <= 12, `aspect=${aspect} deg=${deg} took ${res.totalOps} total ops`);
        if ((aspect === 1 || aspect === 5) && deg === 90) {
          const oldRes = oldMullerFitTurn(from, to, id);
          assert.ok(oldRes.rounds >= 18, `matched old Müller control must exceed bound (got ${oldRes.rounds})`);
          assert.ok(
            res.totalOps <= 6 && res.totalOps * 3 <= oldRes.rounds,
            `aspect=${aspect} 90 deg new=${res.totalOps} vs old=${oldRes.rounds}`,
          );
        }
      }

      // Sheared/deformed cloud compared against fully independent normalized Horn 4x4 optimum.
      const rad60: number = AutoMovieGeometryMath.radians(60);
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
      const resShear = fitTurnCounted(from, sheared, id);
      const foundOpt = measureOptimality(resShear.turn, cov);
      assert.ok(foundOpt.trace >= refOpt.trace * (1 - 1e-4), "found trace must match global maximum");
      const shearErr: number = shortestAngleDeg(resShear.turn, refQ);
      if (shearErr > maxShearedErr) maxShearedErr = shearErr;
      if (shearErr > 1e-6) sawNonzeroApprox = true;
      assert.ok(
        AutoMovieGeometryTolerance.withinRotation(toQuatObj(resShear.turn), toQuatObj(refQ)),
        `sheared aspect=${aspect}: err=${shearErr} deg > 0.5`,
      );
      assert.ok(resShear.totalOps <= 8, `sheared aspect=${aspect} took ${resShear.totalOps} total ops`);
      if (aspect === 15) {
        const oldShear = oldMullerFitTurn(from, sheared, id);
        assert.equal(oldShear.rounds, 64, "old Müller exhausts all 64 rounds on aspect=15 sheared cloud");
        assert.ok(resShear.totalOps <= 8, `new totalOps=${resShear.totalOps} vs old=64`);
      }
    }
    assert.ok(maxRigidErr <= ROTATION_LIMIT_DEG);
    assert.ok(maxShearedErr <= ROTATION_LIMIT_DEG);
    assert.equal(sawNonzeroApprox, true, "expected nonzero approximation error (> 1e-6 deg) confirming early 0.5 deg stop");
  });
});
