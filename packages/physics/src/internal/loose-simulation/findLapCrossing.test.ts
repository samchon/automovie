import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLooseCord,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { createState } from "./createState";
import { findLapCrossing } from "./findLapCrossing";
import { layStart } from "./layStart";
import { listNearLaps } from "./listNearLaps";
import { measureLaps } from "./measureLaps";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";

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
