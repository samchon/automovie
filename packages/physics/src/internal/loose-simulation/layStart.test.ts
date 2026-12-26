import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { beginLag } from "./beginLag";
import { carrySpeeds } from "./carrySpeeds";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { packMemory } from "./packMemory";
import { prepareLag } from "./prepareLag";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { turnMarks } from "./turnMarks";
import { unpackMemory } from "./unpackMemory";

describe("A sheet at the begin", (): void => {
  function move(place: readonly number[], speed: readonly number[]): AutoMoviePhysicsLooseSimulation.ILed["move"] {
    function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[]): IAutoMovieStagedCurve {
      return { kind, width: values.length as 3 | 4, times: Float64Array.of(0, 10), coefficients: Float64Array.from(values.flatMap((value, k) => [value, rates[k], 0, 0])) };
    }
    return { place: curve("place", place, speed), attitude: curve("attitude", [0, 0, 0, 1], [0, 0, 0, 0]) };
  }
  /**
   * A strip of two by one metres whose first point hangs from a root at (0, 3, 0) that moves along x, and some
   * points of whose other end are held at a place that moves along z.
   */
  function begin(points: readonly number[], place: readonly number[]): ILooseCase {
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig", id: "one", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen" }],
        loose: [{
          type: "sheet", id: "strip", triangles: Uint32Array.of(0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4), thickness: 0.001, density: 0.2, stretch: 5000, shear: 2000, bend: 1e-5, material: "linen", damping: 0.5,
          rest: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 1, 1, 0, 1, 2, 0, 1), fixed: [{ link: "root", points: Uint32Array.of(0) }],
        }],
      },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    return prepareLoose(createFindingReport(LOOSE), {
      bodies: [{ body: 0, loose: [0], shape: [], rig, pieces: { body: 0, interval: { start: 0, end: 10 }, holder: -1, ...move([0, 3, 0], [1, 0, 0]), coordinates: [], still: new Float64Array(0) } }],
      led: [{ body: 5, link: 0, material: null, solid: null, move: move(place, [0, 0, 1]) }],
      holds: [{
        statement: 3, during: { start: 0, end: 10 }, turns: false, breaks: null, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
        a: { type: "points", body: 0, part: 0, points: Uint32Array.from(points), weights: Float64Array.from(points, () => 1 / points.length) },
        b: { type: "link", body: 5, link: 0, at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
      contacts: [], changes: [], laws: [], gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, start: "settled", most: 1e9,
    });
  }
  function near(found: ArrayLike<number>, wanted: readonly number[], what: string): void {
    for (const [k, value] of wanted.entries()) assert.ok(Math.abs(found[k] - value) <= 1e-12, `${what}, number ${k}: ${found[k]} instead of ${value}`);
  }

  test("it goes along by the mean of what its holders miss, and only what is held goes the rest", (): void => {
    const { places } = layStart(begin([2], [2.6, 3, 0]), 0);
    near(places, [0, 3, 0, 1.3, 3, 0, 2.6, 3, 0, 0.3, 3, 1, 1.3, 3, 1, 2.3, 3, 1], "held at a point");
    const wide = layStart(begin([2, 5], [2.6, 3, 0.5]), 0);
    near(wide.places, [0, 3, 0, 1.3, 3, 0, 2.6, 3, 0, 0.3, 3, 1, 1.3, 3, 1, 2.6, 3, 1], "held between two points");
  });

  test("it lies as its root carries it when its holders are where it needs them", (): void => {
    near(layStart(begin([2], [2, 3, 0]), 0).places, [0, 3, 0, 1, 3, 0, 2, 3, 0, 0, 3, 1, 1, 3, 1, 2, 3, 1], "in place");
  });

  test("each point takes the speeds of its holders by 1 over the square of its distance to them", (): void => {
    const one: ILooseCase = begin([2], [2, 3, 0]);
    const { speeds } = carrySpeeds(one, createState(one, layStart(one, 0), 0, one.rest), 0);
    // The corner beside the root is 1 metre from it and the root of 5 from the other holder.
    near(speeds, [1, 0, 0, 0.5, 0, 0.5, 0, 0, 1, 5 / 6, 0, 1 / 6, 0.5, 0, 0.5, 1 / 6, 0, 5 / 6], "speeds");
  });

  test("its state comes back from its memory with all that small steps keep", (): void => {
    const one: ILooseCase = begin([2], [2, 3, 0]);
    const from: ILooseState = createState(one, layStart(one, 0), 0, one.rest);
    assert.ok(from.swept);
    const state: ILooseState = {
      ...from, step: 1 / 960, jumped: true,
      swept: {
        ...from.swept, wear: from.swept.wear.map((_, k) => k / 100), radii: from.swept.radii.map((radius, k) => radius / (k + 1)),
        glues: [
          { statement: 7, point: 4, solid: -1, points: [0, 1, 3], weights: [0.5, 0.25, 0.25], anchor: [0, 0, 0.002], bears: Infinity },
          { statement: 8, point: 1, solid: 2, points: [], weights: [], anchor: [1, 2, 3], bears: 5 },
        ],
        entries: [{ statement: 9, matter: 0, cell: 2, place: [1.5, 0, 0.25] }], lips: [[1, 4], [0, 3]],
      },
    };
    const read = unpackMemory(one, packMemory(one, state, 0));
    assert.equal(read.begins, false);
    assert.deepEqual([...read.fresh.matters], []);
    assert.deepEqual([...read.fresh.groups], []);
    assert.deepEqual(read.state.swept, state.swept);
    assert.deepEqual([read.state.step, read.state.jumped], [state.step, state.jumped]);
    for (const name of ["places", "speeds", "before", "past", "rest", "bases"] as const) assert.deepEqual(read.state[name], state[name], name);

    const [whole] = packMemory(one, state, 0);
    const short = unpackMemory(one, [{ ...whole, memory: whole.memory.subarray(0, whole.memory.length - 2) }]);
    assert.equal(short.begins, true, "a memory that was cut short is none");
    assert.deepEqual([...short.fresh.matters], [0]);
    assert.deepEqual([...short.state.places], [...state.places]);
  });

  test("a newly laid part begins with an empty memory while another keeps its own, without a finding", (): void => {
    const strip = {
      type: "sheet" as const, triangles: Uint32Array.of(0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4), thickness: 0.001, density: 0.2, stretch: 5000, shear: 2000, bend: 1e-5, material: "linen", damping: 0.5,
      rest: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 1, 1, 0, 1, 2, 0, 1), fixed: [{ link: "root", points: Uint32Array.of(0) }],
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig", id: "two", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen" }],
        loose: [{ ...strip, id: "first" }, { ...strip, id: "second" }],
      },
      digest: "two", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    const report = createFindingReport(LOOSE);
    const one: ILooseCase = prepareLoose(report, {
      bodies: [{ body: 0, loose: [0, 1], shape: [], rig, pieces: { body: 0, interval: { start: 0, end: 10 }, holder: -1, ...move([0, 3, 0], [1, 0, 0]), coordinates: [], still: new Float64Array(0) } }],
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0.5, end: 1 }, start: "settled", most: 1e9,
    });
    const from: ILooseState = createState(one, layStart(one, 0.5), 0.5, one.rest);
    assert.ok(from.swept);
    const state: ILooseState = {
      ...from, step: 1 / 960, jumped: true, since: 0,
      before: from.places.map((value, k) => value + (k < 18 ? 0.1 : 0.2)),
      past: from.speeds.map((value, k) => value + (k < 18 ? 0.3 : 0.4)),
      swept: {
        ...from.swept,
        wear: from.swept.wear.map((_, k) => (k + 1) / 100),
        radii: from.swept.radii.map((radius, k) => radius / (k + 2)),
        glues: [
          { statement: 7, point: 2, solid: -1, points: [0, 1, 3], weights: [0.5, 0.25, 0.25], anchor: [0, 0, 0.002], bears: Infinity },
          { statement: 8, point: 8, solid: -1, points: [6, 7, 9], weights: [0.5, 0.25, 0.25], anchor: [0, 0, 0.002], bears: Infinity },
        ],
        entries: [{ statement: 9, matter: 0, cell: 1, place: [1, 0, 0.2] }, { statement: 10, matter: 1, cell: 2, place: [1.5, 0, 0.3] }],
        lips: [[1, 4], [7, 10]],
      },
    };
    const [first, second] = packMemory(one, state, 0.5);
    const fresh: ILooseState = createState(one, layStart(one, 0.5), 0.5, one.rest);
    const expectedSwept = state.swept;
    const freshSwept = fresh.swept;
    assert.ok(expectedSwept);
    assert.ok(freshSwept);

    for (const start of [[first], [first, { ...second, memory: new Float64Array(0) }]]) {
      const read = unpackMemory(one, start);
      assert.deepEqual(report.findings, []);
      assert.equal(read.begins, false);
      assert.deepEqual([...read.fresh.matters], [1]);
      assert.deepEqual([...read.fresh.groups], []);
      assert.deepEqual([read.state.step, read.state.jumped, read.state.since], [0, false, 0.5]);
      assert.deepEqual([...read.state.before.subarray(0, 18)], [...state.before.subarray(0, 18)]);
      assert.deepEqual([...read.state.past.subarray(0, 18)], [...state.past.subarray(0, 18)]);
      assert.deepEqual([...read.state.before.subarray(18)], [...read.state.places.subarray(18)]);
      assert.deepEqual([...read.state.past.subarray(18)], [...read.state.speeds.subarray(18)]);
      assert.ok(read.state.swept);
      assert.deepEqual([...read.state.swept.radii.subarray(0, 6)], [...expectedSwept.radii.subarray(0, 6)]);
      assert.deepEqual([...read.state.swept.radii.subarray(6)], [...freshSwept.radii.subarray(6)]);
      assert.deepEqual(read.state.swept.glues, [expectedSwept.glues[0]]);
      assert.deepEqual(read.state.swept.entries, [expectedSwept.entries[0]]);
      assert.deepEqual(read.state.swept.lips, [expectedSwept.lips[0]]);
    }
  });

  test("mixed memory runs keepShapes and initial overlap marking for newly laid parts while keeping known parts", (): void => {
    const strip = {
      type: "sheet" as const, triangles: Uint32Array.of(0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4), thickness: 0.001, density: 0.2, stretch: 5000, shear: 2000, bend: 1e-5, material: "linen", damping: 0.5,
      rest: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 1, 1, 0, 1, 2, 0, 1), fixed: [],
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig", id: "mixedLag", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen" }, { id: "wall" }],
        loose: [{ ...strip, id: "known" }, { ...strip, id: "added" }],
      },
      digest: "mixedLag", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    const report = createFindingReport(LOOSE);
    const one: ILooseCase = prepareLoose(report, {
      bodies: [{ body: 0, loose: [0, 1], shape: [], rig, pieces: { body: 0, interval: { start: 0, end: 10 }, holder: -1, ...move([0, 3, 0], [0, 0, 0]), coordinates: [], still: new Float64Array(0) } }],
      led: [{
        body: 5, link: 0, material: { id: "wall" },
        solid: { kind: "box", id: "block", material: "wall", halfExtents: { x: 0.5, y: 0.5, z: 0.5 }, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        move: move([0, 3, 0], [0, 0, 0]),
      }],
      holds: [],
      contacts: [{
        statement: 1, during: { start: 0, end: 10 },
        a: [{ body: 0, loose: 0, link: null }, { body: 0, loose: 1, link: null }],
        b: [{ body: 5, loose: null, link: 0 }],
        response: { type: "meets", friction: 0.2 },
        resists: null, breaks: null,
      }],
      changes: [], laws: [], gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0.5, end: 1 }, start: "settled", most: 1e9,
    });
    const baseState: ILooseState = createState(one, layStart(one, 0.5), 0.5, one.rest);
    // Give known part 0 custom saved bases and a saved mark on its first point against solid 0.
    const savedBases: Float64Array = baseState.bases.slice();
    savedBases[0] = 0.25;
    const savedMarks: Uint8Array = baseState.marks.slice();
    savedMarks[0] = 1;
    const savedSunk: Float64Array = baseState.sunk.slice();
    savedSunk[0] = 0.05;
    const saved: ILooseState = { ...baseState, bases: savedBases, marks: savedMarks, sunk: savedSunk };
    const [knownPacked, addedPacked] = packMemory(one, saved, 0.5);
    // Newly laid part 1 enters with shifted places and empty memory.
    const shiftedAddedPlaces: Float64Array = addedPacked.places.slice();
    shiftedAddedPlaces[0] += 0.12;
    const mixedStart = [knownPacked, { ...addedPacked, places: shiftedAddedPlaces, memory: new Float64Array(0) }];

    // 1. beginLag keeps known part 0's saved bases while updating newly laid part 1's bases via keepShapes.
    const lagBegun = beginLag(one, prepareLag(one), mixedStart, 1 / 60);
    assert.equal(lagBegun.goesOn, true);
    assert.deepEqual([...lagBegun.freshMatters], [1]);
    assert.equal(lagBegun.state.bases[0], 0.25);
    assert.ok(Math.abs(lagBegun.state.bases[18] - 0.12) <= 1e-12);

    // 2. turnMarks runs initial overlap marking (sunk > 0) for newly laid part 1 while preserving known part 0's mark and sunk.
    const unpacked = unpackMemory(one, mixedStart);
    const span = prepareSpan(one, 0.5, 1, unpacked.state);
    const turned = turnMarks(one, span, unpacked.state, 0.5, unpacked.begins, unpacked.fresh);
    assert.equal(turned.marks[0], 1);
    assert.equal(turned.sunk[0], 0.05);
    // Point 6 (first point of newly laid part 1, at x=0.12, y=3, z=0) lies deep inside the box centred at (0, 3, 0).
    assert.ok(turned.sunk[6] > 0.3, `expected fresh part initial overlap sunk > 0.3, got ${turned.sunk[6]}`);
    assert.equal(turned.marks[6], 0);
  });

  test("directional level hold constrains only its declared directions and preserves unconstrained axes", (): void => {
    // Sheet resting around x = 0.5, y = 1.0002, z = 0.2 with a Y-only level hold whose b.at.position is (0, 1.0, 0).
    // layStart must project ONLY along Y (to y = 1.0) and NEVER teleport X or Z toward (0, *, 0).
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig", id: "cuff", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen" }],
        loose: [{
          type: "sheet", id: "patch", triangles: Uint32Array.of(0, 1, 2), thickness: 0.001, density: 0.2,
          stretch: 5000, shear: 2000, bend: 1e-5, material: "linen", damping: 0.5,
          rest: Float64Array.of(0.5, 1.0002, 0.2, 0.6, 1.0002, 0.2, 0.5, 0.9, 0.3), fixed: [],
        }],
      },
      digest: "cuff", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    const one: ILooseCase = prepareLoose(createFindingReport(LOOSE), {
      bodies: [{ body: 0, loose: [0], shape: [], rig, pieces: { body: 0, interval: { start: 0, end: 10 }, holder: -1, ...move([0, 0, 0], [0, 0, 0]), coordinates: [], still: new Float64Array(0) } }],
      led: [{ body: 5, link: 0, material: null, solid: null, move: move([0, 0, 0], [0, 0, 0]) }],
      holds: [{
        statement: 1, during: { start: 0, end: 10 }, turns: false, breaks: null,
        directions: Float64Array.of(0, 1, 0),
        a: { type: "points", body: 0, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
        b: { type: "link", body: 5, link: 0, at: { position: { x: 0, y: 1.0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
      contacts: [], changes: [], laws: [], gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, start: "settled", most: 1e9,
    });
    const { places } = layStart(one, 0);
    // Point 0 keeps x = 0.5 and z = 0.2 while projecting y to 1.0; points 1 and 2 also stay at x >= 0.5.
    near(places, [0.5, 1.0, 0.2, 0.6, 1.0002, 0.2, 0.5, 0.9, 0.3], "Y-only level hold preserves X and Z");
  });

  test("directional hold in the axes of a loose cord site lays the cord end at the target rather than folding along rest axes", (): void => {
    const count: number = 10;
    const length: number = 0.5;
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig", id: "cord", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }],
        loose: [{
          type: "cord", id: "cord", closed: false, radius: 0.004, density: 0.1, stretch: null, bend: 0, twist: 0, damping: 0, material: "hemp",
          rest: Float64Array.from({ length: 3 * (count + 1) }, (_, k) => (k % 3 === 0 ? (length * k) / 3 / count : 0)),
          fixed: [{ link: "root", points: Uint32Array.of(0) }],
        }],
      },
      digest: "cord", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    const one: ILooseCase = prepareLoose(createFindingReport(LOOSE), {
      bodies: [{ body: 0, loose: [0], shape: [], rig, pieces: { body: 0, interval: { start: 0, end: 10 }, holder: -1, ...move([0, 0, 0], [0, 0, 0]), coordinates: [], still: new Float64Array(0) } }],
      led: [{ body: 5, link: 0, material: null, solid: null, move: move([0, 0, 0], [0, 0, 0]) }],
      holds: [{
        statement: 3, during: { start: -1, end: 100 }, turns: false, breaks: null,
        directions: Float64Array.of(1, 0, 0),
        a: { type: "link", body: 5, link: 0, at: { position: { x: 0.2, y: -length, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        b: { type: "points", body: 0, part: 0, points: Uint32Array.of(count), weights: Float64Array.of(1) },
      }],
      contacts: [], changes: [], laws: [], gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.25 }, start: "settled", most: 1e9,
    });
    const { places } = layStart(one, 0);
    // Point 10 is laid at the target (0.2, -0.5, 0) instead of folded horizontally to (0.2, 0, 0).
    near(places.subarray(3 * count, 3 * count + 3), [0.2, -length, 0], "cord end with loose-site directional hold");
  });
});
