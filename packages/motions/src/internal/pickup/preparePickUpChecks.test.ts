import type { IAutoMovieMotionHumanPreparedLimb } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePickUpChecks } from "./preparePickUpChecks";

const arm: IAutoMovieMotionHumanPreparedLimb = {
  type: "limb", limb: "leftArm", start: 0, end: 1,
  swivel: { times: [0], width: 1, degree: 0, coefficients: [0] },
  twist: { times: [0], width: 1, degree: 0, coefficients: [0] },
  position: { times: [0], width: 3, degree: 0, coefficients: [0, 0, 0] },
  rotation: {
    times: [0, 0.72], width: 4, degree: 0, coefficients: [0, 0, 0],
    origins: [0, 0, 0, 1],
  },
};

test("subdivision retains clear earlier sites and rechecks each repaired site once", () => {
  const checks = preparePickUpChecks([0.25, 0.5, 0.75, 1]);
  const reads: number[] = [];
  for (let site = checks.next(); site !== undefined; site = checks.next()) {
    const { start, time, end, tried } = site;
    reads.push(time);
    if ((time === 0.75 || time === 0.375) && !tried)
      checks.changed(start, time, end, arm);
  }
  assert.deepEqual(reads, [
    0.25, 0.5, 0.75, 0.125, 0.375, 0.375, 0.625, 0.75, 0.875, 1,
  ]);
  // The original quarter instants and all added midpoints remain in the
  // displayed audit. The moving wrist has an independent key at 0.72 s.
  assert.deepEqual(checks.times, [0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1]);
  assert.ok(checks.probes.has(0.72));
  assert.ok(checks.probes.has(0.3125));
  const ordered: number[] = [...checks.probes].sort((a, b) => a - b);
  for (let i: number = 1; i < ordered.length; ++i)
    assert.ok(ordered[i]! - ordered[i - 1]! <= 1 / 30 + 1e-12);
});

test("a wider approach refit invalidates earlier probes and pins its accepted key", () => {
  const checks = preparePickUpChecks([0.25, 0.5, 0.75, 1, 1.1]);
  assert.equal(checks.next()?.time, 0.25);
  assert.equal(checks.next()?.time, 0.5);
  const span = checks.approach(arm, 1, 0.5);
  assert.equal(span.start, 0);
  assert.equal(span.end, 1);
  assert.ok(span.sites.includes(0.72));
  assert.ok(span.sites.includes(0.375));
  // The peak need not coincide with the first failing quarter.
  checks.changed(span.start, 0.625, span.end, arm);
  const reads: number[] = [];
  for (let site = checks.next(); site !== undefined; site = checks.next()) {
    reads.push(site.time);
    if (site.time === 1) assert.equal(site.start, 0.875);
    assert.equal(site.tried, site.time === 0.625);
  }
  assert.ok(reads.includes(0.25));
  assert.ok(reads.includes(0.5));
  assert.ok(reads.includes(0.625));
  assert.equal(new Set(reads).size, reads.length);
  assert.equal(checks.approach(arm, 1, 0.5).end, 0.625);
  assert.equal(checks.approach(arm, 1, 0.75).start, 0.625);
  assert.equal(reads.at(-1), 1.1);
});

test("reopening a free approach retains all interior clearance obligations", () => {
  const checks = preparePickUpChecks([0.25, 0.5, 0.75, 1, 1.1]);
  checks.approach(arm, 1, 0.5);
  checks.changed(0, 0.25, 1, arm);
  checks.changed(0.25, 0.75, 1, arm);
  checks.changed(0.75, 1, 1.1, arm);
  assert.deepEqual(checks.interior(0.25, 0.75), []);
  assert.deepEqual(checks.interior(0, 1), [0.25, 0.75]);
  while (checks.next() !== undefined) {
    // Consume the original checks before changing both flanks.
  }
  checks.changed(0, 0.5, 1, arm);
  const visited: number[] = [];
  for (let site = checks.next(); site !== undefined; site = checks.next())
    if (site.tried) visited.push(site.time);
  assert.deepEqual(visited, [0.25, 0.5, 0.75]);
});

test("repairs the first added approach probes while bounding later subdivision", (): void => {
  const checks: ReturnType<typeof preparePickUpChecks> = preparePickUpChecks([0.25, 0.5, 0.75, 1, 1.1]);
  const span: ReturnType<typeof checks.approach> = checks.approach(arm, 1, 0.5);
  checks.changed(span.start, 0.5, span.end, arm);
  const original: Set<number> = new Set(checks.times);
  const added: number[] = [...checks.probes].filter(
    (time: number): boolean => 0 < time && time < 1 && !original.has(time),
  ).sort((a: number, b: number): number => a - b);
  assert.ok(added.length > 0);
  const seen: number[] = [];
  for (let check: ReturnType<typeof checks.nextWithRepairs> = checks.nextWithRepairs(1);
    check !== undefined; check = checks.nextWithRepairs(1)) {
    if (!original.has(check.time)) seen.push(check.time);
  }
  assert.deepEqual(seen, added);
  const peak: number = added[0]!;
  const interval: ReturnType<typeof checks.approach> = checks.approach(arm, 1, peak);
  assert.ok(interval.sites.includes(peak));
  const before: number[] = [...checks.times];
  checks.changed(interval.start, peak, interval.end, arm);
  let retried: number = 0;
  for (let check: ReturnType<typeof checks.nextWithRepairs> = checks.nextWithRepairs(1);
    check !== undefined; check = checks.nextWithRepairs(1))
    if (check.time === peak && check.tried) ++retried;
  assert.equal(retried, 1);
  assert.deepEqual(checks.times, before);
  assert.ok([...checks.probes].some((time: number): boolean =>
    0 < time && time < 1 && !before.includes(time),
  ));
});
