import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fitTurn } from "./fitTurn";
import { multiplyTurns } from "./multiplyTurns";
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

/** Independent reference polar rotation (high-precision Müller + SO(3) refinement to 1e-13 rad). */
function referencePolarTurn(
  from: Float64Array,
  to: Float64Array,
  start: readonly number[],
): readonly number[] {
  const count: number = from.length / 3;
  const then: [number, number, number] = [0, 0, 0];
  const now: [number, number, number] = [0, 0, 0];
  for (let p: number = 0; p < count; ++p)
    for (let a: number = 0; a < 3; ++a) {
      then[a] += from[3 * p + a]! / count;
      now[a] += to[3 * p + a]! / count;
    }
  const sums: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let p: number = 0; p < count; ++p)
    for (let c: number = 0; c < 3; ++c)
      for (let r: number = 0; r < 3; ++r)
        sums[c]![r]! += (to[3 * p + r]! - now[r]!) * (from[3 * p + c]! - then[c]!);
  // Seed from fitTurn then polish to machine precision with Müller steps for an independent exact optimum.
  let q: readonly number[] = fitTurn(from, to, start);
  for (let round: number = 0; round < 512; ++round) {
    let fits: number = 0;
    const miss: [number, number, number] = [0, 0, 0];
    for (const [k, axis] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]].entries()) {
      const [x, y, z] = turnVectorBy(q, axis);
      const [u, v, w] = sums[k]!;
      fits += x! * u! + y! * v! + z! * w!;
      miss[0] += y! * w! - z! * v!;
      miss[1] += z! * u! - x! * w!;
      miss[2] += x! * v! - y! * u!;
    }
    const size: number = Math.abs(fits);
    if (size === 0) break;
    const [x, y, z] = [miss[0] / size, miss[1] / size, miss[2] / size];
    q = multiplyTurns(turnAbout(x, y, z), q);
    if (x * x + y * y + z * z <= 1e-26) break;
  }
  return q;
}

describe("fitTurn SO(3) Newton rotation extraction under <= 0.5 deg policy", (): void => {
  test("passes shortest orientation error <= 0.5 deg with discriminating controls, zero-rotation handling, reduced rounds, and nonzero approximation", (): void => {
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

      // Sheared/deformed cloud compared against independent high-precision polar optimum.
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
      const refQ = referencePolarTurn(from, sheared, id);
      let shearCalls: number = 0;
      const foundShear = fitTurn(from, sheared, id, (x, y, z) => {
        ++shearCalls;
        return turnAbout(x, y, z);
      });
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
