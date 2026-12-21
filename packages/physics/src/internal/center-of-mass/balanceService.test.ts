import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryOutwardIntervalOperations as Outward,
} from "@automovie/geometry";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { evaluateSupportMargin } from "./evaluateSupportMargin";
import { prepareMassModel } from "./prepareMassModel";
import { resolveCapturePoint } from "./resolveCapturePoint";
import { resolveCenterOfMassEnclosure } from "./resolveCenterOfMassEnclosure";

describe("unified Physics balance service (G5)", () => {
  test("Audit #8 counterexample: rejects exactly representable off-line point (0.5, 2^-53) at zero tolerance", () => {
    const segment = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    ];
    const offLine = { x: 0.5, y: 0, z: Number.EPSILON / 2 }; // 2^-53
    const strict = evaluateSupportMargin(offLine, segment, 0);
    assert.equal(strict.status, "unsupported");
    assert.ok(strict.margin < 0);
    assert.ok(strict.enclosure[1] < 0);
    assert.ok(Math.abs(strict.margin + Number.EPSILON / 2) <= 1e-30);

    // Exact on-line point is supported even at zero tolerance.
    const onLine = evaluateSupportMargin({ x: 0.5, y: 0, z: 0 }, segment, 0);
    assert.equal(onLine.status, "supported");
    assert.equal(onLine.margin, 0);
    assert.deepEqual(onLine.enclosure, [0, 0]);
  });

  test("admits moment-sum rounding noise within declared FILM_REFINEMENT and marks straddling enclosures undecided", () => {
    const segment = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    ];
    // Moment-sum rounding residual ~1e-16 m around on-line point with FILM_REFINEMENT = 1e-3 m.
    const noisy = {
      center: { x: 0.5, y: 1, z: 2.89e-17 },
      x: Outward.encloseOutwardInterval(0.5 - 1e-15, 0.5 + 1e-15),
      y: Outward.encloseOutwardInterval(1 - 1e-15, 1 + 1e-15),
      z: Outward.encloseOutwardInterval(-1e-15, 1e-15),
      mass: 70,
    };
    const admitted = evaluateSupportMargin(noisy, segment, Film.FILM_REFINEMENT);
    assert.equal(admitted.status, "supported");

    // Enclosure straddling -tolerance is reported as undecided, never falsely supported or unsupported.
    const tol: number = 1e-3;
    const straddling = {
      center: { x: 0.5, y: 1, z: tol },
      x: Outward.encloseOutwardInterval(0.5, 0.5),
      y: Outward.encloseOutwardInterval(1, 1),
      z: Outward.encloseOutwardInterval(tol - 1e-4, tol + 1e-4),
      mass: 70,
    };
    const undecided = evaluateSupportMargin(straddling, segment, tol);
    assert.equal(undecided.status, "undecided");
    assert.ok(undecided.enclosure[0] < -tol);
    assert.ok(undecided.enclosure[1] >= -tol);
  });

  test("polygon support returns positive interior margin, negative exterior margin and outward normal", () => {
    const square = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 1, y: 0, z: 1 },
      { x: 0, y: 0, z: 1 },
    ];
    const inside = evaluateSupportMargin({ x: 0.5, y: 0, z: 0.25 }, square, 0);
    assert.equal(inside.status, "supported");
    assert.ok(Math.abs(inside.margin - 0.25) <= 1e-12);
    assert.ok(Math.abs(inside.outwardNormal.z + 1) <= 1e-12);

    const outside = evaluateSupportMargin({ x: 1.3, y: 0, z: 0.5 }, square, 1e-3);
    assert.equal(outside.status, "unsupported");
    assert.ok(Math.abs(outside.margin + 0.3) <= 1e-12);
    assert.ok(Math.abs(outside.outwardNormal.x - 1) <= 1e-12);
  });

  test("resolveCenterOfMassEnclosure bounds world CoM and refuses missing bones", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const model = prepareMassModel({
      mass: 30,
      segments: [
        { bone: "hips", mass: 10, point: { x: 0, y: 0, z: 0 }, inertia: { x: 1, y: 1, z: 1 }, axes: identity },
        { bone: "spine", mass: 20, point: { x: 0, y: 0.3, z: 0 }, inertia: { x: 1, y: 1, z: 1 }, axes: identity },
      ],
    });
    const bones: (IAutoMovieResolvedBone | undefined)[] = [];
    bones[Index.hips] = {
      bone: "hips",
      localRotation: identity,
      worldPosition: { x: 0, y: 1, z: 0 },
      worldRotation: identity,
    };
    const missing = resolveCenterOfMassEnclosure(model, bones);
    assert.equal(missing.success, false);
    if (!missing.success) assert.equal(missing.termination, "missingEvidence");

    bones[Index.spine] = {
      bone: "spine",
      localRotation: identity,
      worldPosition: { x: 0, y: 1.2, z: 0 },
      worldRotation: identity,
    };
    const ok = resolveCenterOfMassEnclosure(model, bones);
    assert.equal(ok.success, true);
    if (ok.success) {
      // Exact CoM y = (10 * 1.0 + 20 * 1.5) / 30 = 40 / 30 = 4/3.
      assert.ok(Math.abs(ok.value.center.y - 4 / 3) <= 1e-14);
      assert.ok(ok.value.y[0] <= 4 / 3 && 4 / 3 <= ok.value.y[1]);
    }
  });

  test("resolveCapturePoint follows IHMC omega_0 = sqrt(g / L) and refuses non-positive L", () => {
    const g: number = 9.81;
    const res = resolveCapturePoint({
      center: { x: 0.2, y: 1.0, z: -0.1 },
      velocity: { x: 1.5, y: 0, z: -0.5 },
      floor: 0,
      gravity: g,
    });
    assert.equal(res.success, true);
    if (res.success) {
      const omega: number = Math.sqrt(g);
      assert.ok(Math.abs(res.value.frequency - omega) <= 1e-14);
      assert.ok(Math.abs(res.value.capturePoint.x - (0.2 + 1.5 / omega)) <= 1e-14);
      assert.ok(Math.abs(res.value.capturePoint.z - (-0.1 - 0.5 / omega)) <= 1e-14);
      assert.equal(res.value.capturePoint.y, 0);
    }

    const bad = resolveCapturePoint({
      center: { x: 0, y: 0, z: 0 },
      velocity: { x: 1, y: 0, z: 0 },
      floor: 0,
    });
    assert.equal(bad.success, false);
    if (!bad.success) assert.equal(bad.termination, "invalidInput");
  });
});
