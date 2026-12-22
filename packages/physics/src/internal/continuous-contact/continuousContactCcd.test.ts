import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsContinuousContact as Ccd } from "../../operations/AutoMoviePhysicsContinuousContact";

describe("AutoMoviePhysicsContinuousContact (CS-16 #4)", () => {
  test("conservativeNonlinearCcd catches curved parabolic trajectory that tunnels past endpoints", () => {
    // Trajectory y(t) = 0.05 - 0.8 * t * (1 - t): starts at 0.05 m, dips to -0.15 m
    // at t = 0.5, ends at 0.05 m. Pure endpoint linear CCD on [0, 1] sees constant
    // y = 0.05 > 0 and misses the collision; adaptive chord splitting catches it
    // before the true crossing t* = 0.5 - sqrt(0.15 / 0.8) ~= 0.066987.
    const y = (t: number): number => 0.05 - 0.8 * t * (1 - t);
    const maxDev = (t0: number, t1: number): number => {
      // Exact maximum deviation of quadratic -0.8 * t * (1 - t) from its secant on [t0, t1]:
      // |y''| / 8 * (t1 - t0)^2 = 1.6 / 8 * (t1 - t0)^2 = 0.2 * (t1 - t0)^2.
      const h = t1 - t0;
      return 0.2 * h * h;
    };
    const linearCcd = (t0: number, t1: number, inflatedMin: number): number | null => {
      const d0 = y(t0) - inflatedMin;
      const d1 = y(t1) - inflatedMin;
      if (d0 <= 0) return 0;
      if (d1 <= 0) return d0 / (d0 - d1);
      return null;
    };

    const result = Ccd.conservativeNonlinearCcd({
      distance: y,
      maxDeviation: maxDev,
      linearCcd,
      minDistance: 0,
      tmax: 1,
      conservativeRescaling: 0.9,
      maxSubdivisions: 64,
    });

    assert.equal(result.status, "hit");
    const trueImpact = 0.5 - Math.sqrt(0.15 / 0.8);
    assert.ok(result.toi > 0 && result.toi <= trueImpact, `expected 0 < toi <= ${trueImpact}, got ${result.toi}`);
    assert.ok(y(result.toi) >= 0, `conservative toi must remain collision-free: y(toi)=${y(result.toi)}`);
  });

  test("conservativeNonlinearCcd certifies clear curved trajectories with zero false positives", () => {
    // Trajectory stays strictly above 0.2 m on [0, 1].
    const y = (t: number): number => 0.5 - 0.3 * Math.sin(Math.PI * t);
    const maxDev = (t0: number, t1: number): number => {
      const h = t1 - t0;
      return (0.3 * Math.PI * Math.PI / 8) * h * h;
    };
    const linearCcd = (t0: number, t1: number, inflatedMin: number): number | null => {
      const d0 = y(t0) - inflatedMin;
      const d1 = y(t1) - inflatedMin;
      if (d0 <= 0) return 0;
      if (d1 <= 0) return d0 / (d0 - d1);
      return null;
    };

    const result = Ccd.conservativeNonlinearCcd({
      distance: y,
      maxDeviation: maxDev,
      linearCcd,
      minDistance: 0,
      tmax: 1,
    });

    assert.equal(result.status, "clear");
    assert.ok(result.subdivisions >= 1);
  });

  test("conservativeNonlinearCcd returns typed undecided witness when subdivision budget exhausts", () => {
    const result = Ccd.conservativeNonlinearCcd({
      distance: () => 0.001,
      maxDeviation: () => 1.0,
      linearCcd: () => null,
      minDistance: 0,
      tmax: 1,
      maxSubdivisions: 8,
      filmSecondOffset: 2.5,
    });

    assert.equal(result.status, "undecided");
    assert.equal(result.verdict.type, "undecided");
    assert.equal(result.verdict.termination, "exhausted");
    assert.equal(result.verdict.witness?.filmSecond, 2.5);
    assert.equal(result.verdict.witness?.task, "conservativeNonlinearCcd");
    assert.equal(result.verdict.witness?.iterations, 8);
  });

  test("collisionFreeStepSize shrinks tmax monotonically across candidates", () => {
    const observedTmax: number[] = [];
    const impacts: (number | null)[] = [0.7, 0.35, 0.6, 0.2, null];

    const res = Ccd.collisionFreeStepSize(impacts.length, (i, tmax) => {
      observedTmax.push(tmax);
      const toi = impacts[i]!;
      if (toi !== null && toi <= tmax) return { status: "hit", toi };
      return { status: "clear" };
    });

    assert.equal(res.status, "hit");
    assert.equal(res.alphaMax, 0.2);
    assert.equal(res.hitIndex, 3);
    assert.deepEqual(observedTmax, [1, 0.7, 0.35, 0.35, 0.2]);
  });

  test("tightInclusionTolerances normalizes time vs spatial tolerances by 3 * maxLinf4", () => {
    const v0 = { x: 0, y: 10, z: 0 };
    const v1 = { x: 0, y: -10, z: 0 };
    const f0 = { x: 0, y: 0, z: 0 };
    const f1 = { x: 0.01, y: 0, z: 0 };
    const f2 = { x: 0, y: 0, z: 0.01 };
    const tol = Ccd.computeVertexFaceTolerances(v0, f0, f1, f2, v1, f0, f1, f2, 1e-6);
    // Displacement is 20 m -> time tol = 1e-6 / (3 * 20) = 1/6e7; edge length is 0.01 m -> u,v = 1e-6 / 0.03.
    assert.ok(Math.abs(tol.time - 1e-6 / 60) < 1e-15);
    assert.ok(Math.abs(tol.u - 1e-6 / 0.03) < 1e-12);
    assert.ok(Math.abs(tol.v - 1e-6 / 0.03) < 1e-12);

    // Stationary edge-edge pair falls back to max tolerances cleanly without division by zero.
    const zeroTol = Ccd.computeEdgeEdgeTolerances(f0, f0, f0, f0, f0, f0, f0, f0, 1e-6, 0.5, 0.25);
    assert.equal(zeroTol.time, 0.5);
    assert.equal(zeroTol.u, 0.25);
    assert.equal(zeroTol.v, 0.25);
  });

  test("castShapesNonlinear resolves translating and rotating sphere impacts and directional grazing separation", () => {
    const r1 = 0.2;
    const r2 = 0.1;
    const sphereSupport = (radius: number) => (dir: { x: number; y: number; z: number }) => {
      const len = Math.hypot(dir.x, dir.y, dir.z);
      if (len === 0) return { x: radius, y: 0, z: 0 };
      return { x: (dir.x / len) * radius, y: (dir.y / len) * radius, z: (dir.z / len) * radius };
    };
    const sphereQuery = (pos12: { position: { x: number; y: number; z: number } }) => {
      const d = Math.hypot(pos12.position.x, pos12.position.y, pos12.position.z);
      const nx = d > 0 ? pos12.position.x / d : 1;
      const ny = d > 0 ? pos12.position.y / d : 0;
      const nz = d > 0 ? pos12.position.z / d : 0;
      const dist = d - (r1 + r2);
      return {
        intersecting: dist <= 0,
        distance: dist,
        point1: { x: nx * r1, y: ny * r1, z: nz * r1 },
        point2: { x: -nx * r2, y: -ny * r2, z: -nz * r2 },
        normal1: { x: nx, y: ny, z: nz },
      };
    };

    // Sphere 2 moves from x = 1.3 toward stationary sphere 1 at origin at -2 m/s -> impact at t = 0.5 s.
    const idQ = { x: 0, y: 0, z: 0, w: 1 };
    const zero = { x: 0, y: 0, z: 0 };
    const hit = Ccd.castShapesNonlinear({
      motion1: { positionAt: () => ({ position: zero, rotation: idQ }), linearVelocity: zero, angularVelocity: zero, localCenter: zero },
      radius1: r1,
      support1: sphereSupport(r1),
      motion2: { positionAt: (t) => ({ position: { x: 1.3 - 2 * t, y: 0, z: 0 }, rotation: idQ }), linearVelocity: { x: -2, y: 0, z: 0 }, angularVelocity: zero, localCenter: zero },
      radius2: r2,
      support2: sphereSupport(r2),
      queryContact: sphereQuery,
      startTime: 0,
      endTime: 1,
    });
    assert.equal(hit.status, "hit");
    assert.ok(Math.abs(hit.toi - 0.5) < 1e-4, `expected toi ~0.5, got ${hit.toi}`);

    // Already touching at t = 0 while separating at +1 m/s:
    // stopAtPenetration stops at t = 0, whereas directional mode reports clear (no false stop).
    const sepProps = {
      motion1: { positionAt: () => ({ position: zero, rotation: idQ }), linearVelocity: zero, angularVelocity: zero, localCenter: zero },
      radius1: r1,
      support1: sphereSupport(r1),
      motion2: { positionAt: (t: number) => ({ position: { x: r1 + r2 - 0.001 + t, y: 0, z: 0 }, rotation: idQ }), linearVelocity: { x: 1, y: 0, z: 0 }, angularVelocity: zero, localCenter: zero },
      radius2: r2,
      support2: sphereSupport(r2),
      queryContact: sphereQuery,
      startTime: 0,
      endTime: 1,
    };
    const stopRes = Ccd.castShapesNonlinear({ ...sepProps, mode: { type: "stopAtPenetration" } });
    assert.equal(stopRes.status, "hit");
    assert.equal(stopRes.toi, 0);

    const dirRes = Ccd.castShapesNonlinear({
      ...sepProps,
      mode: { type: "directional", sumLinearThickness: 0.05, maxAngularThickness: 0.1 },
    });
    assert.equal(dirRes.status, "clear");
  });
});
