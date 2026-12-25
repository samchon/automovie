import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { solveCatenaryRest } from "./solveCatenaryRest";

describe("Analytical catenary and plumb-line rest initialization", (): void => {
  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeCordCase(fixedPoints: readonly number[], restCoords: readonly number[]) {
    const cord: IAutoMovieRigLooseCord = {
      type: "cord",
      id: "chain",
      closed: false,
      radius: 0.005,
      density: 0.2,
      stretch: null,
      bend: 0,
      twist: 0,
      material: "hemp",
      rest: Float64Array.from(restCoords),
      fixed: [{ link: "root", points: Uint32Array.from(fixedPoints) }],
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "one",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "hemp" }],
        loose: [cord],
      },
      digest: "one",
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
    const one = prepareLoose(createFindingReport("solveCatenaryRest"), {
      bodies: [
        {
          body: 0,
          rig,
          loose: [0],
          shape: [],
          pieces: {
            body: 0,
            interval: { start: 0, end: 1 },
            holder: -1,
            place: stillCurve("place", [0, 2, 0]),
            attitude: stillCurve("attitude", [0, 0, 0, 1]),
            coordinates: [],
            still: new Float64Array(0),
          },
        },
      ],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: "settled",
      most: 1e7,
    });
    return { one, laid: createState(one, layStart(one, 0), 0, one.rest) };
  }

  test("places a single-pinned horizontal cord directly on the vertical plumb line", (): void => {
    const rest: number[] = [];
    for (let i: number = 0; i <= 4; ++i) rest.push(i * 0.25, 0, 0);
    const { one, laid } = makeCordCase([0], rest);
    const solved = solveCatenaryRest(one, laid);
    for (let i: number = 0; i <= 4; ++i) {
      assert.ok(Math.abs(solved.places[3 * i]! - 0) < 1e-12);
      assert.ok(Math.abs(solved.places[3 * i + 1]! - (2 - i * 0.25)) < 1e-12);
      assert.ok(Math.abs(solved.places[3 * i + 2]! - 0) < 1e-12);
    }
  });

  test("places a two-pinned slack cord on a symmetric hanging catenary", (): void => {
    // 6-segment cord of total length 1.5 m spanning two pins 1.0 m apart horizontally.
    // Rest shape laid as a V so arc length L = 1.5 m > span 1.0 m.
    const rest: number[] = [
      0, 0, 0,
      0.1666666667, 0.186339, 0,
      0.3333333333, 0.372678, 0,
      0.5, 0.559017, 0,
      0.6666666667, 0.372678, 0,
      0.8333333333, 0.186339, 0,
      1, 0, 0,
    ];
    const { one, laid } = makeCordCase([0, 6], rest);
    const solved = solveCatenaryRest(one, laid);
    // Endpoints remain pinned at (0, 2, 0) and (1, 2, 0).
    assert.ok(Math.abs(solved.places[0]! - 0) < 1e-12 && Math.abs(solved.places[1]! - 2) < 1e-12);
    assert.ok(Math.abs(solved.places[18]! - 1) < 1e-12 && Math.abs(solved.places[19]! - 2) < 1e-12);
    // Midpoint hangs symmetrically at x = 0.5 and strictly below y = 2.
    assert.ok(Math.abs(solved.places[9]! - 0.5) < 1e-6, `mid x=${solved.places[9]}`);
    assert.ok(solved.places[10]! < 1.6, `mid y=${solved.places[10]} should hang well below 2`);
    // Symmetry: points 1 & 5 and 2 & 4 share heights.
    assert.ok(Math.abs(solved.places[4]! - solved.places[16]!) < 1e-6);
    assert.ok(Math.abs(solved.places[7]! - solved.places[13]!) < 1e-6);
  });

  test("handles very slack narrow-span catenaries without negative asinh cancellation", (): void => {
    // Narrow horizontal span 0.01 m with total length 2.0 m produces large negative v = s0 / a << -1e8.
    const rest: number[] = [
      0, 0, 0,
      0.0025, 0.5, 0,
      0.005, 1.0, 0,
      0.0075, 0.5, 0,
      0.01, 0, 0,
    ];
    const { one, laid } = makeCordCase([0, 4], rest);
    const solved = solveCatenaryRest(one, laid);
    for (let i: number = 0; i < solved.places.length; ++i)
      assert.ok(Number.isFinite(solved.places[i]!), `non-finite coordinate at ${i}: ${solved.places[i]}`);
    // Midpoint hangs below pins at y = 2.
    assert.ok(solved.places[7]! < 1.2, `expected deep sag below 1.2, got ${solved.places[7]}`);
  });
});
