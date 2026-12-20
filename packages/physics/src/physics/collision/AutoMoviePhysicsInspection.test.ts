import type { IAutoMovieSweptCapsuleCollision as Sweep } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsInspection as inspection } from "./AutoMoviePhysicsInspection";

const zero = { x: 0, y: 0, z: 0 };
const origin = { position: zero, rotation: { ...zero, w: 1 } };

test("support keeps signed normal gap separate from planar slip and missing samples", () => {
  const support = { kind: "support", path: "foot", maxGap: 0.01, maxSlip: 0.05 } as const;
  assert.equal(inspection.contact(support).value.type, "unsupported");
  const sample = { frame: origin, anchor: zero, point: { x: 0.1, y: -0.02, z: 0 } };
  const result = inspection.contact({ ...support, sample });
  assert.ok(result.success && result.value.kind === "support");
  assert.equal(result.value.gap, -0.02);
  assert.equal(result.value.slip, 0.1);
  assert.equal(result.value.violations.length, 2);
  assert.equal(inspection.continuity({ kind: "step", boundary: "cut", path: "foot" }).value.type, "excluded");
  const custody = inspection.continuity({ kind: "custody", allowed: [null], holder: "a", path: "prop" });
  assert.ok(custody.success && custody.value.type === "checked");
  assert.equal(custody.value.violations.length, 1);
});

test("the tightest whole-part allowance is half open and unordered", () => {
  const row = { first: "b", second: "a", startSeconds: 1, endSeconds: 2, maxPenetration: 0.2 };
  const rows = [row, { ...row, first: "a", second: "b", maxPenetration: 0.1 },
    { ...row, firstJoints: ["hand"], maxPenetration: 0 }];
  assert.equal(inspection.allowances(rows, 1).get("a")?.get("b"), 0.1);
  assert.equal(inspection.allowances(rows, 2).size, 0);
  assert.equal(inspection.classify("proxy", 0.1, 0, 0.2), "proxy");
  assert.equal(inspection.classify("displayed", 0.1, 0, 0.2), "permitted");
});

test("interior affine contact survives endpoint separation, proxy status and budget refusal", () => {
  const sphere = (x: number, to: number): Sweep.ISpan => ({
    a0: { ...zero, x }, b0: { ...zero, x }, a1: { ...zero, x: to }, b1: { ...zero, x: to },
    radius: 0.25, basis: "displayed",
  });
  const request = { first: sphere(-1, 1), second: sphere(0, 0),
    startSeconds: 4, endSeconds: 6, maxPenetration: 0, maxIntervals: 1 };
  const result = inspection.sweep(request);
  assert.ok(result.success && result.value.type === "confirmed");
  assert.equal(result.value.seconds, 5);
  assert.equal(inspection.sweep({ ...request, maxIntervals: 0 }).value.type, "deferred");
  assert.equal(inspection.sweep({ ...request, second: sphere(4, 4) }).value.type, "clear");
  assert.equal(inspection.sweep({ ...request, first: { ...request.first, basis: "proxy" } }).value.type, "proxy");
});

test("clearance signs use exact affine endpoints and radii, including a rounded tangent", () => {
  function line(x: number, radius: number): Sweep.ISpan {
    const a = { ...zero, x };
    const b = { ...a, y: 1 };
    return { a0: a, a1: a, b0: b, b1: b, radius, basis: "displayed" };
  }
  const request = { first: line(0, 0.5), second: line(1, 0.5),
    startSeconds: 0, endSeconds: 1, maxIntervals: 1, maxPenetration: 0 };
  assert.equal(inspection.sweep(request).value.type, "clear");
  assert.equal(inspection.sweep({ ...request, first: line(0, 0.5 + Number.EPSILON / 2) }).value.type, "confirmed");
  assert.equal(inspection.sweep({ ...request, second: line(1, 0.5 - Number.EPSILON / 4) }).value.type, "clear");
  const skew = { ...request.second, a0: { x: 0, y: 0.5, z: -1 }, a1: { x: 0, y: 0.5, z: -1 },
    b0: { x: 0, y: 0.5, z: 1 }, b1: { x: 0, y: 0.5, z: 1 } };
  assert.equal(inspection.sweep({ ...request, second: skew }).value.type, "confirmed");
  const almost = line(0, 1);
  // The exact sum exceeds 1, but subtracting these operands loses the smaller radius.
  assert.equal(inspection.sweep({ ...request, first: line(1, Number.MIN_VALUE), second: almost }).value.type,
    "deferred");
});
