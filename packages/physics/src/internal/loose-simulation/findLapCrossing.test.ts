import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLooseCord,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseLapTouch } from "./ILooseLapTouch";
import { createState } from "./createState";
import { findLapCrossing } from "./findLapCrossing";
import { layStart } from "./layStart";
import { listNearLaps } from "./listNearLaps";
import { listNearPairs } from "./listNearPairs";
import { measureLaps } from "./measureLaps";
import { measureWay } from "./measureWay";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readMover } from "./readMover";
import { standFrame } from "./standFrame";
import { standStep } from "./standStep";
import { tellContactFit } from "./tellContactFit";

describe("findLapCrossing and measureLaps thin-cord crossing detection", (): void => {
  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeCordBody(body: number, points: readonly (readonly [number, number, number])[], radius: number) {
    const cord: IAutoMovieRigLooseCord = {
      type: "cord",
      id: `c${body}`,
      closed: false,
      radius,
      density: 0.1,
      stretch: null,
      bend: 0,
      twist: 0,
      material: "hemp",
      rest: Float64Array.from(points.flat()),
      fixed: [],
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: `r${body}`,
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "hemp", friction: 0.2, restitution: 0 }],
        loose: [cord],
      },
      digest: `r${body}`,
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
    };
    return {
      body,
      loose: [0] as readonly number[],
      shape: [] as readonly never[],
      rig,
      pieces: {
        body,
        interval: { start: 0, end: 10 },
        holder: -1,
        place: stillCurve("place", [0, 0, 0]),
        attitude: stillCurve("attitude", [0, 0, 0, 1]),
        coordinates: [],
        still: new Float64Array(0),
      },
    };
  }

  function makeCase(
    coords: readonly (readonly (readonly [number, number, number])[])[],
    radius: number = 0.01,
    contacts: Parameters<typeof prepareLoose>[1]["contacts"] = [],
  ) {
    const one = prepareLoose(createFindingReport("findLapCrossing"), {
      bodies: coords.map((pts, i) => makeCordBody(i, pts, radius)),
      led: [],
      holds: [],
      contacts,
      changes: [],
      laws: [],
      gravity: { x: 0, y: 0, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: coords.map((pts, i) => ({
        part: { body: i, link: null, loose: 0 },
        places: Float64Array.from(pts.flat()),
        speeds: new Float64Array(3 * pts.length),
        rest: null,
        memory: new Float64Array(0),
      })),
      most: 1e8,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    return { one, state, span };
  }

  test.each([0, 2 ** 24])("bounds a passage before the midpoint with a common offset of %i m", (origin): void => {
    // y = 3/32 - t(1-t)(1-2t) is clear at 0, 1/2 and 1,
    // but the two middles coincide exactly at 1/4.
    const height: number = 3 / 32;
    const { one, state, span } = makeCase([
      [[-0.5, origin, 0], [0.5, origin, 0]],
      [[0, origin + height, -0.5], [0, origin + height, 0.5]],
    ]);
    const rates = new Float64Array(12);
    rates[7] = rates[10] = -1;
    const motion = { initial: rates, final: rates, start: 0, end: 1 };
    const before = state.places;
    assert.equal(findLapCrossing(one, span.weave, [], before, before), null);
    const hit = findLapCrossing(one, span.weave, [], before, before, motion);
    assert.ok(hit);
    const y = (t: number): number => height - t * (1 - t) * (1 - 2 * t);
    assert.equal(y(0.25), 0);
    assert.ok(hit.share > 0 && hit.share < 0.25);
    assert.ok(y(hit.share) >= 0.02 && y(hit.share + one.time) <= 0.02);
    // The largest excursion is sqrt(3)/18. Moving the baseline up
    // to 1/8 leaves more than the sum of the radii throughout.
    const higher = before.slice();
    higher[7] = higher[10] = origin + 1 / 8;
    assert.ok(1 / 8 - Math.sqrt(3) / 18 > 0.02);
    assert.equal(findLapCrossing(one, span.weave, [], higher, higher, motion), null);
    rates[1] = rates[4] = -1;
    assert.equal(findLapCrossing(one, span.weave, [], before, before, motion), null);
  });

  test("a turning piece keeps its clearance even when neither end normal separates the middle", (): void => {
    // The second line is y = h + s z with |s| <= 1/32. The two
    // infinite lines have distance h / sqrt(1 + s^2) at every time.
    const h = 1 / 512;
    const radius = 1 / 2048;
    const { one, state, span } = makeCase([
      [[-0.5, 0, 0], [0.5, 0, 0]],
      [[0, h + 1 / 64, -0.5], [0, h - 1 / 64, 0.5]],
    ], radius);
    assert.ok(h / Math.sqrt(1 + 1 / 32 ** 2) > 2 * radius);
    const before = state.places;
    const after = before.slice();
    [after[7], after[10]] = [before[10], before[7]];
    const rates = new Float64Array(12);
    rates[7] = -1 / 32;
    rates[10] = 1 / 32;
    const motion = { initial: rates, final: rates, start: 0, end: 1 };
    assert.equal(findLapCrossing(one, span.weave, [], before, after, motion), null);
  });

  test("a fast approach brackets entry within a quarter diameter even inside the time tolerance", (): void => {
    const radius = 1 / 2048;
    const { one, state, span } = makeCase([
      [[-0.5, 0, 0], [0.5, 0, 0]],
      [[0, 1 / 128, -0.5], [0, 1 / 128, 0.5]],
    ], radius);
    const before = state.places;
    const after = before.slice();
    after[7] = after[10] = -1 / 128;
    const rates = new Float64Array(12);
    rates[7] = rates[10] = -16;
    const motion = { initial: rates, final: rates, start: 0, end: 1 / 1024 };
    assert.ok(motion.end < one.time);
    const hit = findLapCrossing(one, span.weave, [], before, after, motion);
    assert.ok(hit);
    const remaining = 1 / 128 - 16 * motion.end * hit.share - 2 * radius;
    assert.ok(remaining >= 0 && remaining <= radius / 2);
  });

  test("a changed terminal rate can take a listed cord through a stationary sphere", (): void => {
    // y(t) = 1/8 - t²(1 - t). Only the terminal rate changes.
    // At the midpoint the end of the cord coincides with the centre.
    const radius: number = 1 / 64;
    const { one: base } = makeCase([[[0, 1 / 8, 0], [1, 1 / 8, 0]]], radius);
    const one = prepareLoose(createFindingReport("listed-cord"), {
      ...base.props,
      led: [{
        body: 1, link: 0, material: { id: "stone", friction: 0.5, restitution: 0 },
        solid: {
          kind: "sphere", id: "ball", radius, material: "stone",
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) },
      }],
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    const frame = readMover(one.movers[one.carriers[0]], null, 0, "right");
    const listed = listNearPairs(one, span, state, [frame], 0, 1, { least: 0.25 });
    const speeds = state.speeds.slice();
    speeds[1] = 1;
    assert.equal(1 / 8 - 0.5 ** 2 * (1 - 0.5), 0);
    for (const count of [1, 2]) {
      const pairs = listed.pairs.filter(({ pair }) => pair.points.length === count);
      assert.equal(pairs.length, 1);
      assert.ok(Math.abs(pairs[0].gap - (1 / 8 - 2 * radius)) <= one.distance);
      const near = { ...listed, near: pairs[0].gap, pairs };
      assert.ok(measureWay(one, near, state, state, [[frame, frame]], 0, 1) < 1);
      assert.ok(measureWay(one, near, state, { ...state, speeds }, [[frame, frame]], 0, 1) > 1);
    }
  });

  test("a short chord can graze a sphere between two separated cord positions", (): void => {
    const radius = 1 / 16;
    const x = 0.025, y = 0.123;
    // The first endpoint translates along x, and the piece extends in z.
    // At both ends the distance exceeds both radii. At t = 1/2 it
    // misses by 2 mm, although the whole chord is shorter than a radius.
    assert.ok(x * x + y * y > 4 * radius * radius);
    assert.ok(2 * x < radius);
    const { one: base } = makeCase([[[-x, y, 0], [-x, y, 1]]], radius);
    const one = prepareLoose(createFindingReport("shallow-cord"), {
      ...base.props,
      led: [{
        body: 1, link: 0, material: { id: "stone", friction: 0.5, restitution: 0 },
        solid: {
          kind: "sphere", id: "ball", radius, material: "stone",
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) },
      }],
    });
    assert.ok(2 * radius - y > one.distance);
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    const frame = readMover(one.movers[one.carriers[0]], null, 0, "right");
    const listed = listNearPairs(one, span, state, [frame], 0, 1, { least: 0.25 });
    const speeds = Float64Array.of(2 * x, 0, 0, 2 * x, 0, 0);
    const after = { ...state, speeds, places: Float64Array.of(x, y, 0, x, y, 1) };
    for (const count of [1, 2]) {
      const pairs = listed.pairs.filter(({ pair }) => pair.points.length === count);
      assert.equal(pairs.length, 1);
      assert.ok(pairs[0].gap > 0);
      const near = { ...listed, pairs };
      assert.ok(measureWay(one, near, state, state, [[frame, frame]], 0, 1) < 1);
      assert.ok(measureWay(one, near, { ...state, speeds }, after, [[frame, frame]], 0, 1) > 1);
    }
  });

  test("a later clear step preserves an earlier two-sided fit excess and a yielding lap stays free", (): void => {
    const { one, span, state } = makeCase([
      [[-0.5, 0, 0], [0.5, 0, 0]],
      [[0, 0.02, -0.5], [0, 0.02, 0.5]],
    ]);
    const cross = span.weave.crosses.get(1)!;
    const frame = standFrame(one, span, state, 0, 1);
    const first = standStep(one, state, 0, 0.5);
    const clear = standStep(one, state, 0.5, 1);
    const unit: number = 2 ** -14;
    const block = {
      interval: { start: 0, end: 1 }, part: 0, step: 1, points: 2, link: -1, depth: 0,
      places: new Float32Array(6), speeds: new Float32Array(6), error: unit,
    };
    const check = (give: number | null, depth: number) => {
      const rule = { ...cross.rule, layers: [], give };
      const touch: ILooseLapTouch = {
        pair: { cross: { ...cross, rule }, a: 4, b: 1, last: null, gone: false },
        depth, anchor: [0, 0, 0], feet: [0.5, 0.5], strikes: false, slides: false, turns: false,
        place: [0, 0.01, 0], normal: [0, 1, 0], approach: [0, 0, 0], force: [0, 1, 0],
      };
      const report = createFindingReport("contact-fit");
      tellContactFit({ ...one, report, distance: 16 * unit },
        [{ ...frame, steps: [{ ...first, laps: [touch] }, clear] }], [[block], [block]], []);
      return report.findings.map(({ kind, value }) => ({ kind, value }));
    };
    assert.deepEqual(check(null, 14 * unit), []);
    assert.deepEqual(check(null, 15 * unit), [{ kind: "undecided", value: [0.5, 17 * unit] }]);
    assert.deepEqual(check(1, 15 * unit), []);
  });

  test("locates first crossing threshold at share 0.4 unlisted and 0.45 listed and agrees with measureLaps", (): void => {
    // Orthogonal unit segments: segment 0 along X at y=0, segment 1 along Z moving from y=+0.1 to y=-0.1.
    // Summed radii = 0.02 -> unlisted threshold least = 0.02 -> share = (0.1 - 0.02) / 0.2 = 0.4.
    // Listed threshold least = 0.02 / 2 = 0.01 -> share = (0.1 - 0.01) / 0.2 = 0.45.
    const { one, state, span } = makeCase([
      [[-0.5, 0, 0], [0.5, 0, 0]],
      [[0, 0.1, -0.5], [0, 0.1, 0.5]],
    ], 0.01);
    const before = state.places.slice();
    const after = before.slice();
    after[7] = -0.1;
    after[10] = -0.1;

    // Unlisted: no active lap pair passed.
    const unlisted = findLapCrossing(one, span.weave, [], before, after);
    assert.ok(unlisted !== null);
    assert.ok(Math.abs(unlisted.share - 0.4) <= 1 / 512, `unlisted share=${unlisted.share} vs 0.4`);
    assert.ok(Math.abs(unlisted.near - 0.02) < 1e-12);
    assert.ok(measureLaps(one, span.weave, [], before, after) > 1, "measureLaps agrees on hazard");

    // Listed: pair listed as near -> threshold halves to 0.01 -> share = 0.45.
    const listedLaps = listNearLaps(one, span.weave, { ...state, speeds: Float64Array.of(0, 0, 0, 0, 0, 0, 0, -6, 0, 0, -6, 0) }, 0.1);
    assert.ok(listedLaps.length >= 1);
    const listed = findLapCrossing(one, span.weave, listedLaps, before, after);
    assert.ok(listed !== null);
    assert.ok(Math.abs(listed.share - 0.45) <= 1 / 512, `listed share=${listed.share} vs 0.45`);
    assert.ok(measureLaps(one, span.weave, listedLaps, before, after) > 1);

    // Common translation of both segments produces zero crossing.
    const shifted = before.slice();
    for (let k: number = 0; k < shifted.length; k += 3) {
      shifted[k]! += 1.5;
      shifted[k + 1]! -= 2.0;
      shifted[k + 2]! += 0.7;
    }
    assert.equal(findLapCrossing(one, span.weave, [], before, shifted), null);
    assert.equal(measureLaps(one, span.weave, [], before, shifted), 0);
  });

  test("honors gone, passes, empty weave, adjacent same-chain, starting separation < near, and selects earliest of two candidates", (): void => {
    // 1. Passes rule -> null.
    {
      const { one, state, span } = makeCase(
        [[[-0.5, 0, 0], [0.5, 0, 0]], [[0, 0.1, -0.5], [0, 0.1, 0.5]]],
        0.01,
        [{ statement: 1, during: { start: -1, end: 10 }, resists: null, breaks: null, response: "passes", a: [{ body: 0, link: null, loose: 0 }], b: [{ body: 1, link: null, loose: 0 }] }],
      );
      const before = state.places.slice();
      const after = before.slice();
      after[7] = -0.1;
      after[10] = -0.1;
      assert.equal(findLapCrossing(one, span.weave, [], before, after), null);
      assert.equal(measureLaps(one, span.weave, [], before, after), 0);
    }

    // 2. Empty weave -> null, gone pair -> null, adjacent same-chain segments -> null.
    {
      const { one, state, span } = makeCase([
        [[-0.5, 0, 0], [0, 0, 0], [0.5, 0, 0]],
        [[0, 0.1, -0.5], [0, 0.1, 0.5]],
      ], 0.01);
      const before = state.places.slice();
      const after = before.slice();
      after[10] = -0.1;
      after[13] = -0.1;
      assert.equal(findLapCrossing(one, { ...span.weave, crosses: new Map() }, [], before, after), null);
      const active = listNearLaps(one, span.weave, { ...state, speeds: Float64Array.from({ length: 15 }, (_, k) => (k >= 9 && k % 3 === 1 ? -6 : 0)) }, 0.1);
      assert.ok(active.length >= 1);
      const gone = active.map((p) => ({ ...p, gone: true }));
      assert.equal(findLapCrossing(one, span.weave, gone, before, after), null);
    }

    // 3. Starting separation < near (0.01 < 0.02) listed: least = min(0.02, 0.01) / 2 = 0.005 -> crosses at share = 0.25 when moving 0.01 -> -0.01.
    {
      const { one, state, span } = makeCase([
        [[-0.5, 0, 0], [0.5, 0, 0]],
        [[0, 0.01, -0.5], [0, 0.01, 0.5]],
      ], 0.01);
      const before = state.places.slice();
      const after = before.slice();
      after[7] = -0.01;
      after[10] = -0.01;
      const listed = listNearLaps(one, span.weave, state, 0.1);
      const hit = findLapCrossing(one, span.weave, listed, before, after);
      assert.ok(hit !== null);
      assert.ok(Math.abs(hit.share - 0.25) <= 1 / 512, `listed deep-start share=${hit.share} vs 0.25`);
    }

    // 4. Two candidates with the earlier crossing listed second: earliest must win.
    {
      const { one, state, span } = makeCase([
        [[-0.5, 0, 0], [0.5, 0, 0]],
        [[-0.2, 0.2, -0.5], [-0.2, 0.2, 0.5]], // crosses at (0.2 - 0.02)/0.3 = 0.6
        [[0.2, 0.08, -0.5], [0.2, 0.08, 0.5]], // crosses at (0.08 - 0.02)/0.3 = 0.2
      ], 0.01);
      const before = state.places.slice();
      const after = before.slice();
      after[7] = -0.1;
      after[10] = -0.1;
      after[13] = -0.22;
      after[16] = -0.22;
      const earliest = findLapCrossing(one, span.weave, [], before, after);
      assert.ok(earliest !== null);
      assert.ok(Math.abs(earliest.share - 0.2) <= 1 / 512, `expected earliest share 0.2, got ${earliest.share}`);
    }
  });
});
