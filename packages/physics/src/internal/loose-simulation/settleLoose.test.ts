import { AutoMovieGeometryGarmentPlacement } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseSheet,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import { raiseObstacles } from "../garment-wear/raiseObstacles";
import { requestGarment } from "../garment-wear/requestGarment";
import { writeGarmentSheet } from "../garment-wear/writeGarmentSheet";
import { block, fabric, left, patch, support } from "../test/garmentPatch";
import { prepareLoose } from "./prepareLoose";
import { settleLoose } from "./settleLoose";
import { settleLooseRest } from "./settleLooseRest";

describe("settleLoose rest layers, STAYS horizon, attitude alignment, and final fault reporting", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };

  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 100),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeSheet(id: string, y: number, fixed: readonly number[], over?: readonly string[]): IAutoMovieRigLooseSheet {
    return {
      type: "sheet",
      id,
      rest: Float64Array.of(0, y, 0, 0.1, y, 0, 0, y, 0.1),
      triangles: Uint32Array.of(0, 1, 2),
      thickness: 0.002,
      density: 0.2,
      stretch: 500,
      shear: 200,
      bend: 0,
      damping: 0.5,
      material: "linen",
      fixed: fixed.length > 0 ? [{ link: "root", points: Uint32Array.from(fixed) }] : [],
      ...(over ? { over } : {}),
    };
  }

  test("aligns whole-attitude holds involving loose points under start=settled while preserving all-rigid bond turns", (): void => {
    // 1. All-rigid hold with turns=true: initial relative turn is preserved (not overwritten to identity).
    const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const rigidRig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "box",
        links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero }, solids: [{ kind: "box", id: "b", material: "stone", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: { position: zero, rotation: still } }] }],
        materials: [{ id: "stone", friction: 0.5, restitution: 0 }],
        loose: [],
      },
      digest: "box",
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: 1,
    };
    const rigidCase = prepareLoose(createFindingReport("settleLoose-rigid-bond"), {
      bodies: [{ body: 0, rig: rigidRig, loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [quarterZ.x, quarterZ.y, quarterZ.z, quarterZ.w]) } }],
      holds: [{
        statement: 1,
        during: always,
        a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
        b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
        directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
        turns: true,
        breaks: null,
      }],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.1 },
      start: "settled",
      most: 1e8,
    });
    const { state: settledRigid } = settleLoose(rigidCase, { left: 1e8 });
    // Relative bond from rotated led frame to identity rigid root is NOT overwritten to identity (0,0,0,1).
    assert.ok(Math.abs(settledRigid.bonds[2]!) > 0.5, `all-rigid bond should preserve initial relative turn, got [${[...settledRigid.bonds]}]`);

    // 2. Loose-point hold with turns=true: aligns bond to identity (0,0,0,1).
    const cord: IAutoMovieRigLooseCord = {
      type: "cord",
      id: "c",
      closed: false,
      radius: 0.005,
      density: 0.1,
      stretch: null,
      bend: 0,
      twist: 0,
      material: "hemp",
      rest: Float64Array.of(0, 0, 0, 0.2, 0, 0),
      fixed: [],
    };
    const cordRig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "cord", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }], loose: [cord] },
      digest: "cord",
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
    const cordCase = prepareLoose(createFindingReport("settleLoose-point-bond"), {
      bodies: [{ body: 0, rig: cordRig, loose: [0], shape: [], pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) } }],
      led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [quarterZ.x, quarterZ.y, quarterZ.z, quarterZ.w]) } }],
      holds: [{
        statement: 2,
        during: always,
        a: { type: "points", body: 0, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
        b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
        directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
        turns: true,
        breaks: null,
      }],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.1 },
      start: "settled",
      most: 1e8,
    });
    const { state: settledCord } = settleLoose(cordCase, { left: 1e8 });
    assert.deepEqual([...settledCord.bonds.subarray(0, 4)], [0, 0, 0, 1]);
  });

  test("silences initial overlap guess without suppressing unresolved settling faults and settles quiet sheet within STAYS budget", (): void => {
    // 1. Quiet all-pinned triangle settles immediately within STAYS = 1/8 s (8 frames * 16 substeps) with zero errors.
    const reportOk = createFindingReport("settleLoose-stays");
    const sheet = makeSheet("s", 0, [0, 1, 2]);
    const sheetRig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "s", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen", friction: 0.5, restitution: 0 }], loose: [sheet] },
      digest: "s",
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
    const quiet = prepareLoose(reportOk, {
      bodies: [{ body: 0, rig: sheetRig, loose: [0], shape: [], pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) } }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.1 },
      start: "settled",
      most: 1e8,
    });
    const budget = { left: 1e8 };
    const { state: settled, rests } = settleLoose(quiet, budget);
    assert.equal(reportOk.findings.length, 0);
    assert.ok(budget.left > 0);
    assert.deepEqual([...settled.places], [...sheet.rest]);
    // A sheet may still creep when it counts as settled, so the play watches it from the begin.
    assert.deepEqual({ since: settled.since, rests }, { since: 0, rests: false });

    // 2. Unpinned falling body in gravity never comes to rest: final undecided fault MUST be reported.
    const reportFail = createFindingReport("settleLoose-unresolved");
    const boxRig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "fall",
        links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero }, solids: [{ kind: "box", id: "b", material: "stone", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: { position: zero, rotation: still } }] }],
        materials: [{ id: "stone", friction: 0.5, restitution: 0 }],
        loose: [],
      },
      digest: "fall",
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: 1,
    };
    const falling = prepareLoose(reportFail, {
      bodies: [{ body: 0, rig: boxRig, loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.1 },
      start: "settled",
      settling: 0.05,
      most: 1e8,
    });
    assert.equal(settleLoose(falling, { left: 1e8 }).rests, false);
    assert.ok(reportFail.findings.some(({ kind }) => kind === "undecided"), "unresolved settling must surface undecided finding");

    // 3. A second physical scale propagates the same unresolved rest status, retained state
    // and ordered speed finding in metres per second.
    for (const scale of [1, 1e-3]) {
      const scaledReport = createFindingReport(`settleLoose-unresolved-${scale}`);
      const scaled = prepareLoose(scaledReport, {
        bodies: [{ body: 0, rig: boxRig, loose: [], shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }], pieces: null }],
        led: [], holds: [], contacts: [], changes: [], laws: [],
        gravity: { x: 0, y: -9.81 * scale, z: 0 },
        tolerance: { distance: 0.001 * scale, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 0.1 }, start: "settled", settling: 0.05 * scale, most: 1e8,
      });
      const budget = { left: 1e8 };
      const settled = settleLoose(scaled, budget);
      assert.equal(settled.rests, false);
      assert.ok(budget.left < 1e8);
      assert.ok(settled.state.places.every((value) => Number.isFinite(value)));
      assert.ok(settled.state.rigids.every((value) => Number.isFinite(value)));
      const finding = scaledReport.findings.find(({ kind }) => kind === "undecided");
      assert.ok(finding, JSON.stringify(scaledReport.findings));
      assert.ok(Number(finding.value) >= 0, `speed finding ${finding.value}`);
      assert.ok(finding.reason.includes("metres per second"), finding.reason);
    }
  });

  test("keeps closing holds active at interval.start shut across runLoose after settling", (): void => {
    // Two separate panels starting 0.2 m apart along X, stitched at interval.start = 0 with closes = 0.125.
    // After start: "settled" draws them shut, the played [0, 1/60] frame must keep them shut instead of re-opening the ramp.
    const rest: Float64Array = Float64Array.of(
      -0.20, 0, 0, -0.10, 0, 0, -0.10, 0.10, 0, -0.20, 0.10, 0,
      0.10, 0, 0, 0.20, 0, 0, 0.20, 0.10, 0, 0.10, 0.10, 0,
    );
    const sheet: IAutoMovieRigLooseSheet = {
      type: "sheet",
      id: "panels",
      rest,
      triangles: Uint32Array.of(0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7),
      thickness: 0.001,
      density: 0.2,
      stretch: 80,
      across: 40,
      shear: 5,
      bend: 0.002,
      material: "knit",
      damping: 0,
      fixed: [{ link: "root", points: Uint32Array.of(0, 3, 5, 6) }],
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "panels",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "knit", friction: 0, restitution: 0 }],
        loose: [sheet],
      },
      digest: "panels",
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
    const pt = (point: number): AutoMoviePhysicsLooseSimulation.IEnd => ({
      type: "points",
      body: 0,
      part: 0,
      points: Uint32Array.of(point),
      weights: Float64Array.of(1),
    });
    const every: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
    const res = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [{
        body: 0,
        rig,
        loose: [0],
        shape: [],
        pieces: {
          body: 0,
          interval: { start: 0, end: 1 / 60 },
          holder: -1,
          place: stillCurve("place", [0, 0, 0]),
          attitude: stillCurve("attitude", [0, 0, 0, 1]),
          coordinates: [],
          still: new Float64Array(0),
        },
      }],
      led: [],
      holds: [
        { statement: 0, during: { start: 0, end: Infinity }, a: pt(1), b: pt(4), directions: every, turns: false, closes: 0.125, breaks: null },
        { statement: 1, during: { start: 0, end: Infinity }, a: pt(2), b: pt(7), directions: every, turns: false, closes: 0.125, breaks: null },
      ],
      contacts: [],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.0001, angle: 1, time: 1 / 60 },
      interval: { start: 0, end: 1 / 60 },
      start: "settled",
      settling: 0.125,
      most: 1e9,
    });
    const endPlaces: Float64Array = res.value.end[0]!.places;
    for (const [a, b] of [[1, 4], [2, 7]] as const) {
      const dx: number = endPlaces[3 * a]! - endPlaces[3 * b]!;
      const dy: number = endPlaces[3 * a + 1]! - endPlaces[3 * b + 1]!;
      const dz: number = endPlaces[3 * a + 2]! - endPlaces[3 * b + 2]!;
      const gap: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      assert.ok(gap < 1e-4, `settled closing hold (${a}, ${b}) reopened to ${gap} m during runLoose`);
    }
  });

  test("settleLooseRest settles directly without running post-settle playback and matches direct settleLoose bit-for-bit", (): void => {
    const sheet: IAutoMovieRigLooseSheet = {
      type: "sheet",
      id: "drape",
      rest: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, -0.1, 0, 0.1, -0.1, 0),
      triangles: Uint32Array.of(0, 1, 2, 1, 3, 2),
      thickness: 0.001,
      density: 0.2,
      stretch: 80,
      across: 40,
      shear: 5,
      bend: 0.002,
      material: "knit",
      damping: 0,
      fixed: [{ link: "root", points: Uint32Array.of(0, 1) }],
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "drape",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "knit", friction: 0, restitution: 0 }],
        loose: [sheet],
      },
      digest: "drape",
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
    const baseProps: AutoMoviePhysicsLooseSimulation.IProps = {
      bodies: [{
        body: 0,
        rig,
        loose: [0],
        shape: [],
        pieces: {
          body: 0,
          interval: { start: 0, end: 1 / 60 },
          holder: -1,
          place: stillCurve("place", [0, 0, 0]),
          attitude: stillCurve("attitude", [0, 0, 0, 1]),
          coordinates: [],
          still: new Float64Array(0),
        },
      }],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.000125, angle: 1, time: 1 / 60 },
      interval: { start: 0, end: 1 / 60 },
      start: "settled",
      settling: 0.5,
      most: 1e9,
    };

    const restOnly = settleLooseRest(baseProps);
    const { state: settledDirect } = settleLoose(prepareLoose(createFindingReport("direct"), baseProps), { left: 1e9 });
    const fullSim = AutoMoviePhysicsLooseSimulation.simulate(baseProps);
    assert.equal(restOnly.value.length, 12);
    for (let i: number = 0; i < restOnly.value.length; ++i)
      assert.equal(Object.is(restOnly.value[i], settledDirect.places[i]), true);
    assert.equal(restOnly.success, fullSim.success);
    assert.equal(restOnly.warnings?.length ?? 0, fullSim.warnings?.length ?? 0);
    const simEnd: Float64Array = fullSim.value.end[0]!.places;
    for (let i: number = 0; i < restOnly.value.length; ++i)
      assert.ok(
        Math.abs(restOnly.value[i]! - simEnd[i]!) < 1e-4,
        `restOnly[${i}]=${restOnly.value[i]} vs simulate[${i}]=${simEnd[i]}`,
      );
  });
});

test("stationary support balances the sheet without stepping and a moving leader keeps the dynamic solve and tells it", (): void => {
  const topology = patch.topology!;
  const start: Float64Array = AutoMovieGeometryGarmentPlacement.placeGarment(topology, patch.placements, support.at, left);
  const sheet = writeGarmentSheet(patch, topology, fabric, start, patch.name, topology.particles, []);
  const obstacles = raiseObstacles([{ ...block, clearance: support.clearance }], fabric.thickness);
  const request = requestGarment(sheet, fabric.thickness, obstacles, [], [], { x: 0, y: -9.81, z: 0 }, fabric.friction);
  for (const moving of [false, true]) {
    const report = createFindingReport("support");
    const one = prepareLoose(report, request);
    const reader = one.clearance!;
    let calls: number = 0;
    const movers = one.movers.map((mover) => {
      const place = mover.move.place;
      const coefficients = place.coefficients.slice();
      if (moving) coefficients[1] = 1;
      return { ...mover, move: { ...mover.move, place: { ...place, coefficients } } };
    });
    const { state } = settleLoose({
      ...one, movers,
      clearance: {
        ...reader,
        readBatch: (...args) => {
          ++calls;
          return reader.readBatch(...args);
        },
      },
    }, { left: request.most }, true);
    for (let k: number = 1; k < state.places.length; k += 3)
      assert.ok(Math.abs(state.places[k]! - support.clearance) <= fabric.thickness);
    // A flat patch over a level block rests after one step, and the way of the next ones tells it. Each looks once.
    if (moving) assert.ok(calls > 6, String(calls));
    else assert.ok(calls <= 6, String(calls));
    // Whoever asks for a rest learns that steps of time took its place, and why.
    const told = report.findings.filter(({ reason }) => reason.includes("does not know"));
    assert.deepEqual(
      told.map(({ kind, reason }) => [kind, reason.includes("a body that moves")]),
      moving ? [["undecided", true]] : [],
    );
  }
});
