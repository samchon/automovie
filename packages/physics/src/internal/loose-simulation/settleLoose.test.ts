import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseSheet,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { prepareLoose } from "./prepareLoose";
import { settleLoose } from "./settleLoose";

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
    const settledRigid = settleLoose(rigidCase, { left: 1e8 });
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
    const settledCord = settleLoose(cordCase, { left: 1e8 });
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
    const settled = settleLoose(quiet, budget);
    assert.equal(reportOk.findings.length, 0);
    assert.ok(budget.left > 0);
    assert.deepEqual([...settled.places], [...sheet.rest]);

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
    settleLoose(falling, { left: 1e8 });
    assert.ok(reportFail.findings.some(({ kind }) => kind === "undecided"), "unresolved settling must surface undecided finding");
  });
});
