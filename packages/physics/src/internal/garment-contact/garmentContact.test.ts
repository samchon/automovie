import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";

function sheet(from: number, to: number = from): Contact.IMotion {
  function xyz(z: number): number[] {
    return [-1, -1, z, 1, -1, z, 0, 1, z];
  }
  return { start: xyz(from), end: xyz(to), indices: [0, 1, 2], deviation: 0 };
}

const trial: Contact.ITrial = {
  cloth: sheet(0), wearer: sheet(1, -1), clearance: 0.01, selfClearance: 0.02,
  activation: 0.025, timeTolerance: 1e-6, budget: 128,
};

test("streamed skin triangles preserve cloth-first order for simultaneous contacts", () => {
  const layer = sheet(0).start;
  const shifted = Array.from(layer, (x, i) => i % 3 ? x : x + 5);
  const cloth = [...Array.from(layer), ...shifted];
  const skin = [...shifted, ...shifted, ...Array.from(layer)];
  const hit = refused({
    ...trial, cloth: { start: cloth, end: cloth, indices: [0, 1, 2, 3, 4, 5], deviation: 0 },
    wearer: { start: skin, end: skin, indices: [0, 1, 2, 3, 4, 5, 6, 7, 8], deviation: 0 },
  });
  assert.equal(hit.pair, "wearer");
  assert.equal(hit.clothFace, 0);
  assert.equal(hit.otherFace, 2);
});

function refused(input: Contact.ITrial): Contact.IWitness {
  const result: Contact.Result = Contact.check(input);
  assert.ok(!result.success && result.value?.first, JSON.stringify(result));
  return result.value.first;
}

test("a fast crossing with clear ends brackets first physical contact without mutating the trial", () => {
  const saved: string = JSON.stringify(trial);
  const hit: Contact.IWitness = refused(trial);
  assert.equal(hit.kind, "overlap");
  assert.equal(hit.pair, "wearer");
  assert.ok(hit.from <= 0.495 && hit.to >= 0.495);
  assert.ok(hit.to - hit.from <= trial.timeTolerance);
  assert.ok(hit.gap <= 0);
  assert.equal(JSON.stringify(trial), saved);
  const active: Contact.Result = Contact.check({ ...trial, wearer: sheet(0.02) });
  assert.ok(active.success && active.value.candidates === 1);
  const far: Contact.Result = Contact.check({ ...trial, wearer: sheet(1) });
  assert.ok(far.success && far.value.candidates === 0);
});

test("an initial through-face piercing is caught even when no endpoint touches", () => {
  // Keep both crossings strictly inside the cloth so only the other
  // triangle owns a piercing edge.
  const xyz: number[] = [0, 0, 1, 0, 0, -1, 0.2, 0, 1];
  const hit: Contact.IWitness = refused({ ...trial, wearer: { ...sheet(0), start: xyz, end: xyz } });
  assert.equal(hit.edgeOn, "other");
  assert.equal(hit.edge, 0);
  assert.ok(nclose(hit.gap, -0.01, 1e-14));
  assert.ok(nclose(hit.from, 0, 1e-14) && nclose(hit.to, 0, 1e-14));
});

test("perpendicular edges grazing midway between their endpoints retain thickness", () => {
  const a: number[] = [-1, 0, 0, 1, 0, 0, 0, 0, -1];
  const b: number[] = [0, -1, 0.01, 0, 1, 0.01, 0, 0, 1];
  const hit: Contact.IWitness = refused({ ...trial, cloth: { ...sheet(0), start: a, end: a },
    wearer: { ...sheet(0), start: b, end: b } });
  assert.ok(nclose(hit.gap, 0, 1e-14));
});

test("disjoint folds collide while a sewn neighbor can share a hinge", () => {
  const start: number[] = [...Array.from(sheet(0).start), ...Array.from(sheet(0.05).start)];
  const end: number[] = [...Array.from(sheet(0).start), ...Array.from(sheet(-0.05).start)];
  const cloth: Contact.IMotion = { start, end, indices: [0, 1, 2, 3, 4, 5], deviation: 0 };
  const hit: Contact.IWitness = refused({ ...trial, cloth, wearer: undefined });
  assert.equal(hit.pair, "self");
  assert.ok(hit.from <= 0.3 && hit.to >= 0.3);
  const adjacent: Contact.Result = Contact.check({ ...trial, wearer: undefined,
    cloth: { ...cloth, end: start, indices: [0, 1, 2, 2, 1, 3] } });
  assert.ok(adjacent.success);
  // Rotate the free corner of the second face through its neighbor.
  // The shared hinge is exempt, the opposite vertex is not.
  const folded: Contact.IWitness = refused({ ...trial, wearer: undefined,
    cloth: { ...cloth, indices: [0, 1, 2, 2, 1, 3] } });
  assert.equal(folded.pair, "self");
  // The fixed opposite corner meets the tilted face before the moving
  // corner reaches z = 0.02. Its altitude to the hinge is 4 / sqrt(5).
  // In that perpendicular section the distance is h*z / hypot(h, z).
  const h: number = 4 / Math.sqrt(5);
  const first: number = (0.05 - 0.02 * h / Math.sqrt(h * h - 0.02 ** 2)) / 0.1;
  assert.ok(folded.from <= first && folded.to >= first, JSON.stringify(folded));
});

test("an open seam is incident at the corners it will sew, and only there", () => {
  // Two faces either side of a slit narrower than the self clearance, whose
  // facing corners 1-3 and 2-4 a seam will join.
  const start: number[] = [-1, 0, 0, 0, -1, 0, 0, 1, 0, 0.005, -1, 0, 0.005, 1, 0, 1, 0, 0];
  const cloth: Contact.IMotion = { start, end: start, indices: [0, 1, 2, 3, 5, 4], deviation: 0 };
  const open = { ...trial, cloth, wearer: undefined };
  assert.equal(refused(open).pair, "self");
  assert.ok(Contact.check({ ...open, sewn: [0, 1, 2, 1, 2, 5] }).success);
  // A corner the seam leaves apart still keeps its distance.
  assert.equal(refused({ ...open, sewn: [0, 1, 2, 1, 4, 5] }).pair, "self");
});

test("a remote curved triangle cannot inflate or hide a nearby vertex sweep", () => {
  const near = Array.from(sheet(0.08).start);
  const skin = [...near.map((x, i) => i % 3 === 0 ? x + 5 : x), ...near];
  function check(vertexDeviations: number[]): Contact.Result {
    return Contact.check({
      ...trial,
      wearer: { start: skin, end: skin, indices: [0, 1, 2, 3, 4, 5], deviation: 0.1, vertexDeviations },
    });
  }
  // Streaming the larger wearer bank uses indices offset by the cloth vertex count.
  assert.ok(check([0.1, 0.1, 0.1, 0, 0, 0]).success);
  for (const i of [3, 4, 5]) {
    const d = [0, 0, 0, 0, 0, 0];
    d[i] = 0.1;
    const result = check(d);
    assert.ok(!result.success && result.value?.first?.kind === "unresolved");
    assert.equal(result.value.first.otherFace, 1);
  }
  for (const d of [[], [0, 0, 0, 0, 0, -1], [0, 0, 0, 0, 0, NaN], [0, 0, 0, 0, 0, 0.11]]) {
    const result = check(d);
    assert.ok(!result.success && result.value === null);
  }
});

test("curved trajectories and exhausted interval budgets cannot certify an advance", () => {
  // Radius 0.1 m, half turn. The chord misses the arc by 0.1 m at its midpoint.
  const uncertain: Contact.IWitness = refused({ ...trial, wearer: { ...sheet(0.08), deviation: 0.1 } });
  assert.equal(uncertain.kind, "unresolved");
  assert.ok(uncertain.gap > 0);
  const short: Contact.IWitness = refused({ ...trial, wearer: sheet(0.1, -0.5), budget: 1 });
  assert.equal(short.kind, "unresolved");
  assert.ok(short.from <= 0.15 && short.to >= 0.15);
  const valid: Contact.Result = Contact.check({ ...trial, wearer: { ...sheet(0.15), deviation: 0.1 } });
  assert.ok(valid.success);
});

test("a tangential sweep stays clear for the entire interval", () => {
  const end: number[] = Array.from(sheet(0.015).end);
  for (let i: number = 0; i < end.length; i += 3) end[i]! += 5;
  const result: Contact.Result = Contact.check({ ...trial, budget: 1,
    wearer: { ...sheet(0.015), end } });
  assert.ok(result.success && result.value.intervals === 1);
});

test("relative friction follows a rotating support point and respects the Coulomb cap", () => {
  // A point at (0.1, 0, 0) rotates a quarter turn about +Y.
  const input: Contact.IFriction = {
    start: { x: 0.1, y: 0, z: 0 }, before: { x: 0.1, y: -0.01, z: 0 },
    projected: { x: 0.1, y: 0, z: 0 }, supportTravel: { x: -0.1, y: 0, z: -0.1 },
    coefficient: 0.5,
  };
  function corrected(coefficient: number): IAutoMovieVector3 {
    const result: ReturnType<typeof Contact.friction> = Contact.friction({ ...input, coefficient });
    assert.ok(result.success);
    return result.value;
  }
  const free: IAutoMovieVector3 = corrected(0);
  const sliding: IAutoMovieVector3 = corrected(0.5);
  const stuck: IAutoMovieVector3 = corrected(20);
  assert.ok(nclose(free.x, 0.1, 1e-14) && nclose(free.z, 0, 1e-14));
  assert.ok(nclose(Math.hypot(sliding.x - free.x, sliding.z), 0.005, 1e-14));
  assert.ok(nclose(stuck.x, 0, 1e-14) && nclose(stuck.z, -0.1, 1e-14));
});

test("report independent bad interval inputs before traversing faces", () => {
  const result: Contact.Result = Contact.check({ ...trial, budget: 0, clearance: NaN,
    cloth: { ...sheet(0), indices: [0, 1, 10] } });
  assert.ok(!result.success && result.value === null);
  assert.deepEqual(result.errors.map((e): string => e.path), ["clearance", "budget", "cloth.indices[0]"]);
});
