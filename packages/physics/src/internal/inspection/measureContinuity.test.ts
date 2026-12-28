import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsInspection } from "../../physics/collision/AutoMoviePhysicsInspection";
import { measureContinuity } from "./measureContinuity";

function identityTransform(
  x: number = 0,
  y: number = 0,
  z: number = 0,
): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

describe("measureContinuity", (): void => {
  test("rejects non-finite translation, rotation, and scale and missing observations without silent pass", (): void => {
    const invalidTransforms: readonly IAutoMovieTransform[] = [
      { ...identityTransform(), translation: { x: NaN, y: 0, z: 0 } },
      { ...identityTransform(), translation: { x: 0, y: Infinity, z: 0 } },
      { ...identityTransform(), translation: { x: 0, y: 0, z: -Infinity } },
      { ...identityTransform(), rotation: { x: 0, y: 0, z: 0, w: 0 } },
      { ...identityTransform(), rotation: { x: NaN, y: 0, z: 0, w: 1 } },
      { ...identityTransform(), rotation: { x: Infinity, y: 0, z: 0, w: 1 } },
      { ...identityTransform(), scale: { x: 0, y: 1, z: 1 } },
      { ...identityTransform(), scale: { x: 1, y: NaN, z: 1 } },
      { ...identityTransform(), scale: { x: 1, y: 1, z: Infinity } },
    ];
    for (const transform of invalidTransforms) {
      const asTransform = AutoMoviePhysicsInspection.continuity({
        kind: "transform",
        path: "scene.prop",
        observation: { kind: "present", transform },
      });
      assert.equal(asTransform.success, true);
      assert.equal(asTransform.value.type, "checked");
      assert.equal(asTransform.value.violations.length, 1);

      const asStep = measureContinuity({
        kind: "step",
        path: "scene.prop",
        boundary: "continuous",
        before: { kind: "present", transform },
        after: { kind: "present", transform: identityTransform() },
        maxDistance: 1,
        maxAngle: 1,
      });
      assert.equal(asStep.success, false);
      assert.equal(asStep.value.type, "unsupported");
      assert.equal(asStep.errors.length, 1);
    }

    // Missing observation vs missing transform.
    const missingObs = measureContinuity({
      kind: "transform",
      path: "scene.prop",
      observation: undefined,
    });
    assert.equal(missingObs.success, false);
    assert.equal(missingObs.value.type, "unsupported");

    const missingTransform = measureContinuity({
      kind: "transform",
      path: "scene.prop",
      observation: { kind: "missing" },
    });
    assert.equal(missingTransform.success, true);
    assert.equal(missingTransform.value.type, "checked");
    assert.equal(missingTransform.value.violations.length, 1);

    // Reflected (negative) invertible scale remains valid.
    const reflected = measureContinuity({
      kind: "transform",
      path: "scene.prop",
      observation: {
        kind: "present",
        transform: { ...identityTransform(), scale: { x: -1, y: 1, z: 1 } },
      },
    });
    assert.equal(reflected.success, true);
    assert.equal(reflected.value.type, "checked");
    assert.equal(reflected.value.violations.length, 0);
  });

  test("excludes cuts and discontinuities with zero transform or distance reads", (): void => {
    let reads: number = 0;
    const spyTransform = (): IAutoMovieTransform => ({
      get translation() {
        ++reads;
        return { x: 0, y: 0, z: 0 };
      },
      get rotation() {
        ++reads;
        return { x: 0, y: 0, z: 0, w: 1 };
      },
      get scale() {
        ++reads;
        return { x: 1, y: 1, z: 1 };
      },
    });
    for (const boundary of ["cut", "discontinuity"] as const) {
      reads = 0;
      const result = AutoMoviePhysicsInspection.continuity({
        kind: "step",
        path: "scene.prop",
        boundary,
        before: { kind: "present", transform: spyTransform() },
        after: { kind: "present", transform: spyTransform() },
        maxDistance: 0.01,
        maxAngle: 0.01,
      });
      assert.equal(result.success, true);
      assert.equal(result.value.type, "excluded");
      assert.equal(reads, 0, `${boundary} must not inspect transforms or compute distances`);
    }
  });

  test("enforces positive-acceptance step bounds on overflow, NaN limits, and exact thresholds without double findings", (): void => {
    // Overflowed finite translation pair (+1e308 -> -1e308) produces Infinity distance, which must violate even finite or Infinite limits.
    const overflowed = measureContinuity({
      kind: "step",
      path: "scene.prop",
      boundary: "continuous",
      before: { kind: "present", transform: identityTransform(1e308, 0, 0) },
      after: { kind: "present", transform: identityTransform(-1e308, 0, 0) },
      maxDistance: 10,
      maxAngle: 1,
    });
    assert.equal(overflowed.success, true);
    assert.equal(overflowed.value.type, "checked");
    assert.equal(overflowed.value.violations.length, 1);
    assert.equal(overflowed.value.violations[0]!.path, "scene.prop.distance");

    // NaN maxDistance / maxAngle must fail positive acceptance rather than silently passing.
    const nanLimit = measureContinuity({
      kind: "step",
      path: "scene.prop",
      boundary: "continuous",
      before: { kind: "present", transform: identityTransform(0, 0, 0) },
      after: { kind: "present", transform: identityTransform(0.5, 0, 0) },
      maxDistance: NaN,
      maxAngle: NaN,
    });
    assert.equal(nanLimit.success, true);
    assert.equal(nanLimit.value.type, "checked");
    assert.equal(nanLimit.value.violations.length, 2);

    // Exact boundary passes; overshoot emits exactly one finding per violated axis.
    const exact = measureContinuity({
      kind: "step",
      path: "scene.prop",
      boundary: "continuous",
      before: { kind: "present", transform: identityTransform(0, 0, 0) },
      after: { kind: "present", transform: identityTransform(0.5, 0, 0) },
      maxDistance: 0.5,
      maxAngle: 0,
    });
    assert.equal(exact.success, true);
    assert.equal(exact.value.type, "checked");
    assert.equal(exact.value.violations.length, 0);

    const exceeded = measureContinuity({
      kind: "step",
      path: "scene.prop",
      boundary: "continuous",
      before: { kind: "present", transform: identityTransform(0, 0, 0) },
      after: {
        kind: "present",
        transform: {
          translation: { x: 1.25, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
      maxDistance: 1,
      maxAngle: 1,
    });
    assert.equal(exceeded.success, true);
    assert.equal(exceeded.value.type, "checked");
    assert.equal(exceeded.value.violations.length, 2);
    assert.equal(exceeded.value.violations[0]!.path, "scene.prop.distance");
    assert.ok(Math.abs((exceeded.value.violations[0]!.overshoot ?? 0) - 0.25) < 1e-12);
    assert.equal(exceeded.value.violations[1]!.path, "scene.prop.angle");
    assert.ok(Math.abs((exceeded.value.violations[1]!.overshoot ?? 0) - (Math.PI / 2 - 1)) < 1e-12);

    // Custody checks.
    const held = measureContinuity({
      kind: "custody",
      path: "scene.prop.holder",
      holder: "hand",
      allowed: ["hand", "table"],
    });
    assert.equal(held.success, true);
    assert.equal(held.value.type, "checked");
    assert.equal(held.value.violations.length, 0);

    const dropped = measureContinuity({
      kind: "custody",
      path: "scene.prop.holder",
      holder: "floor",
      allowed: ["hand", "table"],
    });
    assert.equal(dropped.success, true);
    assert.equal(dropped.value.type, "checked");
    assert.equal(dropped.value.violations.length, 1);

    const unknownHolder = measureContinuity({
      kind: "custody",
      path: "scene.prop.holder",
      holder: undefined,
      allowed: ["hand"],
    });
    assert.equal(unknownHolder.success, false);
    assert.equal(unknownHolder.value.type, "unsupported");
  });
});
