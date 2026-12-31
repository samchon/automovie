import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigLoose, IAutoMovieRigLooseSheet, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFinding } from "../findings/IFinding";
import type { IFindingReport } from "../findings/IFindingReport";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { createState } from "./createState";
import { driveMeshes } from "./driveMeshes";
import { holdMeshes } from "./holdMeshes";
import { layStart } from "./layStart";
import { moveRows } from "./moveRows";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { sweepMeshes } from "./sweepMeshes";
import { withLooseWorkspace } from "./withLooseWorkspace";

describe("holdMeshes basis parity, moveRows fast-path parity, and driveMeshes no-drag parity", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };
  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeTwoPointSheetRig(): IAutoMovieResolvedRig {
    return {
      rig: {
        type: "rig",
        id: "cloth",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "linen" }],
        loose: [{
          type: "sheet",
          id: "sheet",
          triangles: Uint32Array.of(0, 1, 2),
          thickness: 0.001,
          density: 0.2,
          stretch: 1000,
          shear: 500,
          bend: 0,
          material: "linen",
          damping: 0,
          rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
          fixed: [],
        }],
      },
      digest: "cloth",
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
  }

  test("keeps valid distances and the centre of mass when other ties name missing points", (): void => {
    const rig: IAutoMovieResolvedRig = makeTwoPointSheetRig();
    const sheet: IAutoMovieRigLoose = rig.rig.loose![0]!;
    assert.ok(sheet.type === "sheet");
    const tied: IAutoMovieRigLooseSheet = { ...sheet, ties: Uint32Array.of(0, 0, 0, 1, 1, 3, 2) };
    const report: IFindingReport = createFindingReport("sheet-ties");
    const one: ILooseCase = prepareLoose(report, {
      bodies: [{
        body: 0, rig: { ...rig, rig: { ...rig.rig, loose: [tied] } }, loose: [0], shape: [],
        pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
      }],
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 1e-4, angle: 0.1, time: 1e-3 },
      interval: { start: 0, end: 1 }, start: [], most: 1e9,
    });
    assert.deepEqual(report.findings.filter(({ kind }: IFinding): boolean => kind === "reference")
      .map(({ value }: IFinding): IFinding["value"] => value),
      [[0, 0, 0], [0, 0, 2], [0, 0, 3]]);
    const state: ILooseState = createState(one, layStart(one, 0), 0, one.rest);
    const span: ILooseSpan = prepareSpan(one, 0, 1, state);
    // Both points now lie on Z. The second has half the mass and moves twice as far.
    const places: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 4, 0, 1, 0);
    const forces: Float64Array = new Float64Array(9);
    holdMeshes(one, {
      length: 1, places, before: state.places, lightness: Float64Array.of(1, 2, 1), forces,
      states: state.rigids, inerts: new Float64Array(), thrusts: new Float64Array(), moved: new Float64Array(),
    }, span.meshes!.holds, state, 0, 1);
    assert.equal(places[5]! - places[2]!, 1);
    assert.equal(2 * places[2]! + places[5]!, 4);
    assert.equal(forces[2]! + forces[5]!, 0);
    assert.ok(forces.every((force: number, i: number): boolean => i === 2 || i === 5 || force === 0));
  });

  test("a general hold shares the opening of its step across passes", (): void => {
    const one = prepareLoose(createFindingReport("opening"), {
      bodies: [{ body: 0, rig: makeTwoPointSheetRig(), loose: [0], shape: [],
        pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) } }],
      led: [], contacts: [], changes: [], laws: [], gravity: zero, tolerance: { distance: 1e-4, angle: 0.1, time: 1e-3 },
      interval: { start: 0, end: 1 }, start: [], most: 1e9,
      holds: [{
        statement: 7, during: always, turns: false, breaks: null,
        a: { type: "points", body: 0, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
        b: { type: "points", body: 0, part: 0, points: Uint32Array.of(1), weights: Float64Array.of(1) },
        directions: Float64Array.of(0, 1, 0, 0, 0, 1, 1, 0, 0),
      }],
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    for (const start of [-1, 0])
      for (const passes of [2, 4]) {
        let reads = 0;
        const holds = [{ ...one.holds[0], during: { start, end: 100 }, get closes() {
          ++reads;
          return 1;
        } }];
        const cache = { openings: new Map(), targets: new Map() };
        const places = state.places.slice();
        const sweep = {
          length: 0.5, places, before: state.places, lightness: Float64Array.of(1, 2, 1), forces: new Float64Array(9),
          states: state.rigids, inerts: new Float64Array(), thrusts: new Float64Array(), moved: new Float64Array(),
        };
        for (let k = 0; k < passes; ++k) holdMeshes({ ...one, holds }, sweep, [0], state, 0, 0.5, undefined, true, cache);
        assert.equal(reads, start === 0 ? 2 : 1);
        assert.equal(cache.openings.size, 1);
        assert.ok(places.every(Number.isFinite));
        const share = start === 0 ? 0.5 : 0;
        assert.ok(Math.abs(places[0] - places[3] - share * (state.places[0] - state.places[3])) < 1e-12);
      }
  });

  test("holdMeshes identity fast path matches cyclic XYZ basis permutation at exact threshold 3072 and adjacent floats", (): void => {
    const H: number = 1 / 960;
    const identity = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
    const cyclic = Float64Array.of(0, 1, 0, 0, 0, 1, 1, 0, 0);

    for (const threshold of [
      AutoMovieGeometryMath.adjacentFloat64(3072, false),
      3072,
      AutoMovieGeometryMath.adjacentFloat64(3072, true),
      AutoMovieGeometryMath.adjacentFloat64(AutoMovieGeometryMath.adjacentFloat64(3072, true), true),
    ]) {
      const runBasis = (directions: Float64Array) => {
        const hold: AutoMoviePhysicsLooseSimulation.IHold = {
          statement: 7,
          during: always,
          a: { type: "points", body: 0, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
          b: { type: "points", body: 0, part: 0, points: Uint32Array.of(1), weights: Float64Array.of(1) },
          directions,
          turns: false,
          breaks: threshold,
        };
        const one = prepareLoose(createFindingReport("hold-basis"), {
          bodies: [{
            body: 0,
            rig: makeTwoPointSheetRig(),
            loose: [0],
            shape: [],
            pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
          }],
          led: [],
          holds: [hold],
          contacts: [],
          changes: [],
          laws: [],
          gravity: zero,
          tolerance: { distance: 1e-4, angle: 0.1, time: 1e-3 },
          interval: { start: 0, end: 1 },
          start: [],
          most: 1e9,
        });
        const state = createState(one, layStart(one, 0), 0, one.rest);
        const places: Float64Array = Float64Array.of(0.01, 0, 0, 0, 0, 0, 0, 1, 0);
        const sweep: ILooseSweep = {
          length: H,
          places,
          before: places.slice(),
          lightness: Float64Array.of(1, 2, 1),
          forces: new Float64Array(9),
          states: new Float64Array(0),
          inerts: new Float64Array(0),
          thrusts: new Float64Array(0),
          moved: new Float64Array(0),
        };
        const res = holdMeshes(one, sweep, [0], state, 0, H);
        return { parted: res.parted, fx: sweep.forces[0]! };
      };
      const idRes = runBasis(identity);
      const cycRes = runBasis(cyclic);
      assert.equal(idRes.fx, cycRes.fx, `threshold=${threshold}: force mismatch ${idRes.fx} vs ${cycRes.fx}`);
      assert.deepEqual(idRes.parted, cycRes.parted, `threshold=${threshold}: parted mismatch`);
    }
  });

  test("holdMeshes isolates load moments and matches generic path on rotated non-axis mover", (): void => {
    const H: number = 1 / 960;
    const hold: AutoMoviePhysicsLooseSimulation.IHold = {
      statement: 9,
      during: always,
      a: { type: "points", body: 0, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
      b: { type: "link", body: 9, link: 0, at: { position: { x: 0.1, y: 0.2, z: -0.1 }, rotation: still } },
      directions: Float64Array.of(0.6, 0.8, 0),
      turns: false,
      breaks: null,
    };
    const one = prepareLoose(createFindingReport("hold-level-iso"), {
      bodies: [{
        body: 0,
        rig: makeTwoPointSheetRig(),
        loose: [0],
        shape: [],
        pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
      }],
      led: [{
        body: 9,
        link: 0,
        solid: null,
        material: null,
        move: {
          place: stillCurve("place", [0, 0, 0]),
          attitude: stillCurve("attitude", [0, 0, Math.sin(0.3), Math.cos(0.3)]),
        },
      }],
      holds: [hold, { ...hold, statement: 10 }],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 1e-4, angle: 0.1, time: 1e-3 },
      interval: { start: 0, end: 1 },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const sweep: ILooseSweep = {
      length: H,
      places: Float64Array.of(0.5, -0.2, 0.1, 1, 0, 0, 0, 1, 0),
      before: Float64Array.of(0.5, -0.2, 0.1, 1, 0, 0, 0, 1, 0),
      lightness: Float64Array.of(1, 1, 1),
      forces: new Float64Array(9),
      states: new Float64Array(0),
      inerts: new Float64Array(0),
      thrusts: new Float64Array(0),
      moved: new Float64Array(0),
    };
    const res = holdMeshes(one, sweep, [0, 1], state, 0, H);
    assert.equal(res.loads.length, 2);
    assert.notEqual(res.loads[0]!.moment, res.loads[1]!.moment, "load moments must not share mutable reference");
    (res.loads[0]!.moment as unknown as number[])[0] = 999;
    assert.deepEqual(res.loads[1]!.moment, [0, 0, 0]);
  });

  test("moveRows 1-row fast path matches generic carrier path on lag, mixed pinned/mobile, zero diag, and return identity", (): void => {
    const H: number = 0.05;
    const points = [0, 1, 2];
    const moves = Float64Array.of(1, 2, -1, 0.5, -0.5, 1.5, -1, 0.25, 0.75);
    const gives = Float64Array.of(0.02);
    const lag: number = 0.3;

    const run = (withZeroCarrier: boolean, workspace?: ILooseWorkspace) => {
      const places = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
      const sweep: ILooseSweep = {
        workspace,
        length: H,
        places,
        before: places.slice(),
        lightness: Float64Array.of(0, 1.5, 0.5),
        forces: new Float64Array(9),
        states: new Float64Array(13),
        inerts: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
        thrusts: new Float64Array(6),
        moved: new Float64Array(6),
      };
      const misses = Float64Array.of(0.12345);
      const givesSnap = gives.slice();
      const out = moveRows(
        sweep,
        points,
        moves,
        misses,
        gives,
        lag,
        withZeroCarrier ? [{ rigid: 0, moves: new Float64Array(6) }] : [],
      );
      assert.equal(out, misses, "moveRows must return misses buffer identity");
      assert.deepEqual(gives, givesSnap, "gives must remain unchanged");
      return { pull: out[0]!, places: sweep.places, forces: sweep.forces };
    };

    const fast = run(false);
    const generic = run(true);
    assert.ok(Math.abs(fast.pull - generic.pull) <= 1e-13);
    assert.deepEqual(fast.places, generic.places);
    assert.deepEqual(fast.forces, generic.forces);

    let live = 0, peak = 0, copies = 0;
    withLooseWorkspace({
      debit(resource, amount = 1) {
        if (resource === "traversed") copies += amount;
      },
      reserve(bytes) {
        live += bytes;
        peak = Math.max(peak, live);
        return () => { live -= bytes; };
      },
    }, (workspace) => {
      assert.deepEqual(run(false, workspace), fast);
      assert.equal(peak, 0);
      assert.deepEqual(run(true, workspace), generic);
      assert.equal(peak, (1 + 1 + 6 + 6) * 8);
      assert.equal(copies, 2 * gives.byteLength);
      assert.equal(live, 0);
    });

    // Zero diagonal (all pinned and gives = 0) yields pull = 0 cleanly.
    const zeroSweep: ILooseSweep = {
      length: H,
      places: new Float64Array(9),
      before: new Float64Array(9),
      lightness: new Float64Array(3),
      forces: new Float64Array(9),
      states: new Float64Array(0),
      inerts: new Float64Array(0),
      thrusts: new Float64Array(0),
      moved: new Float64Array(0),
    };
    const zeroMiss = Float64Array.of(1.5);
    assert.equal(moveRows(zeroSweep, points, moves, zeroMiss, Float64Array.of(0), 0)[0], 0);
  });

  test("finite water bears only the part of a sheet above the bed and within its banks", () => {
    const one = prepareLoose(createFindingReport("sheet-water"), {
      bodies: [{
        body: 0, rig: makeTwoPointSheetRig(), loose: [0], shape: [],
        pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]),
          attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
      }],
      led: [], holds: [], contacts: [], changes: [], start: [], most: 1000,
      gravity: { x: 0, y: -10, z: 0 }, interval: { start: 0, end: 1 },
      tolerance: { distance: 1e-4, angle: 0.1, time: 1e-3 },
      laws: [{
        type: "fluid", statement: 3, during: always, on: [0], size: null,
        bounded: true, density: 1000, viscosity: 0, flow: { x: 0, y: 0, z: 1 },
        surface: { type: "moves", move: { place: stillCurve("place", [0, 2, 0]),
          attitude: stillCurve("attitude", [0, 0, 0, 1]) } },
        volume: { bedY: 0, outline: [
          { x: -2, y: -1 }, { x: 2, y: -1 }, { x: 2, y: 1 }, { x: -2, y: 1 },
        ] },
      }],
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const step = 1 / 960;
    const shape = prepareSpan(one, 0, 1, state).meshes!.shape(step);
    const drive = (y: number, z: number) => {
      for (let i = 0; i < 3; ++i) {
        state.places[3 * i + 1] = one.rest[3 * i + 1]! + y;
        state.places[3 * i + 2] = z;
      }
      const { pushes, hasDrags } = driveMeshes(one, shape, state, 0, step);
      return { lift: pushes[1]! + pushes[4]! + pushes[7]!, hasDrags };
    };
    const dry = drive(3, 0);
    assert.equal(dry.hasDrags, false);
    assert.deepEqual([drive(-2, 0), drive(0, 2)], [dry, dry]);
    const wet = drive(0, 0);
    assert.ok(wet.hasDrags && wet.lift > dry.lift);
    // The upper triangle has half the length on both sides.
    assert.ok(Math.abs(drive(-0.5, 0).lift - dry.lift - (wet.lift - dry.lift) / 4) < 1e-12);
  });

  test("driveMeshes + sweepMeshes achieve bitwise parity and zero drag storage for equivalent no-drag declarations", (): void => {
    const H: number = 1 / 960;
    const makeCase = (withInactiveField: boolean) => {
      const one = prepareLoose(createFindingReport("drive-parity"), {
        bodies: [{
          body: 0,
          rig: makeTwoPointSheetRig(),
          loose: [0],
          shape: [],
          pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
        }],
        led: [],
        holds: [],
        contacts: [],
        changes: [],
        laws: withInactiveField
          ? [{
              statement: 3,
              type: "field",
              during: { start: 10, end: 20 },
              on: [0],
              field: { kind: "constant", value: { x: 0, y: 5, z: 0 } },
              in: { type: "moves", move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } },
            }] as never
          : [],
        gravity: { x: 0, y: -9.81, z: 0 },
        tolerance: { distance: 1e-4, angle: 0.1, time: 1e-3 },
        interval: { start: 0, end: 1 },
        start: [],
        most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      state.speeds[1] = 1;
      const span = prepareSpan(one, 0, 1, state);
      const driven = driveMeshes(one, span.meshes!.shape(H), state, 0, H);
      assert.equal(driven.hasDrags, false);
      assert.equal(driven.drags.length, 0, "no-drag case must allocate zero drag storage");
      const dummy: ILooseStep = {
        second: H, length: H, state,
        touches: [], laps: [], unlapped: [], hits: [], strikes: [], loads: [], pushes: [],
        left: 0, way: 0, missed: 0, depth: 0, parted: [], dropped: [], snapped: [], loosened: [], freed: [],
      };
      const swept = sweepMeshes(one, span, state, dummy, 0, null, { left: 1e9 }, false);
      return swept.step.state.places;
    };

    const barePlaces = makeCase(false);
    const fieldPlaces = makeCase(true);
    assert.deepEqual(fieldPlaces, barePlaces, "inactive field must produce bitwise-identical places");
  });
});
