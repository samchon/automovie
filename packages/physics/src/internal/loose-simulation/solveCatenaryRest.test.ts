import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { settleLoose } from "./settleLoose";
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

  function makeCordCase(
    fixedPoints: readonly number[],
    restCoords: readonly number[],
    gravity: { readonly x: number; readonly y: number; readonly z: number } = { x: 0, y: -9.81, z: 0 },
  ) {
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
      gravity,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: "settled",
      most: 1e7,
    });
    return { one, laid: createState(one, layStart(one, 0), 0, one.rest) };
  }

  test("an obstacle between two independent hanging cords costs neither plumb start", (): void => {
    const { one: base } = makeCordCase([0], [0, 0, 0, 0.5, 0, 0, 1, 0, 0]);
    const body = base.props.bodies[0]!;
    for (const x of [0, 2, 2.129]) {
      const one = prepareLoose(createFindingReport("two-plumb-lines"), {
        ...base.props,
        bodies: [-2, 2].map((offset, index) => ({
          ...body, body: index, pieces: { ...body.pieces!, body: index, place: stillCurve("place", [offset, 2, 0]) },
        })),
        led: [{
          body: 2, link: 0, material: null,
          solid: {
            kind: "box", id: "bar", material: "stone", halfExtents: { x: 0.125, y: 0.125, z: 0.125 },
            transform: { position: { x, y: 1.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
          move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) },
        }],
      });
      const start = createState(one, layStart(one, 0), 0, one.rest);
      const before = start.places.slice();
      const solved = solveCatenaryRest(one, start);
      assert.deepEqual(start.places, before);
      if (x !== 0) assert.equal(solved, start);
      else assert.deepEqual(solved.places, Float64Array.of(-2, 2, 0, -2, 1.5, 0, -2, 1, 0, 2, 2, 0, 2, 1.5, 0, 2, 1, 0));
    }
  });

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
    // Narrow horizontal span 0.01 m with total length 2.0 m produces large negative v = s0 / a.
    const rest: number[] = [
      0, 0, 0,
      0.0025, 0.5, 0,
      0.005, 1.0, 0,
      0.0075, 0.5, 0,
      0.01, 0, 0,
    ];
    const { one, laid } = makeCordCase([0, 4], rest);
    const solved = solveCatenaryRest(one, laid);
    // Every point stays within the cord's own length of its first pin.
    for (let i: number = 0; i < solved.places.length; i += 3)
      assert.ok(Math.hypot(solved.places[i]!, solved.places[i + 1]! - 2, solved.places[i + 2]!) <= 2.0001, `point ${i / 3}`);
    // Midpoint hangs below pins at y = 2.
    assert.ok(solved.places[7]! < 1.2, `expected deep sag below 1.2, got ${solved.places[7]}`);
  });

  test("handles genuine extreme cancellation d=1e-8, L=2 against bisection mid-sag, unequal pins, oblique gravity, and rejects invalid/obstructed warm starts without mutation", (): void => {
    // 1. Genuine extreme cancellation: horizontal span d = 1e-8, total arc length L ≈ 2.0 -> |s0/a| >> 1e8.
    const d: number = 1e-8;
    const restExtreme: number[] = [
      0, 0, 0,
      0.25 * d, 0.5, 0,
      0.5 * d, 1.0, 0,
      0.75 * d, 0.5, 0,
      d, 0, 0,
    ];
    const { one: extOne, laid: extLaid } = makeCordCase([0, 4], restExtreme);
    const extSolved = solveCatenaryRest(extOne, extLaid);
    for (let i: number = 0; i < extSolved.places.length; i += 3)
      assert.ok(Math.hypot(extSolved.places[i]!, extSolved.places[i + 1]! - 2, extSolved.places[i + 2]!) <= 2.0001, `point ${i / 3}`);
    assert.ok(Math.abs(extSolved.places[0]! - 0) < 1e-15 && Math.abs(extSolved.places[1]! - 2) < 1e-12);
    assert.ok(Math.abs(extSolved.places[12]! - d) < 1e-15 && Math.abs(extSolved.places[13]! - 2) < 1e-12);
    for (let i: number = 0; i < 4; ++i)
      assert.ok(extSolved.places[3 * i]! <= extSolved.places[3 * (i + 1)]! + 1e-15, "monotone horizontal x");
    assert.ok(Math.abs(extSolved.places[4]! - extSolved.places[10]!) < 1e-9, "symmetric heights");
    // Independent bisection for catenary parameter a solving 2*a*sinh(d/(2a)) = L.
    const L: number = 4 * Math.hypot(0.25 * d, 0.5);
    let lo: number = 1e-12;
    let hi: number = 1;
    for (let it: number = 0; it < 100; ++it) {
      const mid: number = 0.5 * (lo + hi);
      if (2 * mid * Math.sinh(d / (2 * mid)) > L) lo = mid;
      else hi = mid;
    }
    const aRef: number = 0.5 * (lo + hi);
    const expectedSag: number = aRef * (Math.cosh(d / (2 * aRef)) - 1);
    const actualSag: number = 2 - extSolved.places[7]!;
    assert.ok(Math.abs(actualSag - expectedSag) < 1e-5, `actualSag=${actualSag} vs bisection=${expectedSag}`);

    // 2. Vertically aligned unequal pins (dh = 0, dy = 0.4, L > 0.4) & oblique gravity plumb line.
    const vertRest: number[] = [0, 0, 0, 0.4, 0.2, 0, 0, 0.4, 0];
    const { one: vOne, laid: vLaid } = makeCordCase([0, 2], vertRest);
    const vSolved = solveCatenaryRest(vOne, vLaid);
    assert.ok(vSolved.places[4]! < 2, `vertical pin midpoint should hang below 2, got ${vSolved.places[4]}`);
    assert.ok(Math.abs(vSolved.places[3]!) < 1e-12);

    const { one: obOne, laid: obLaid } = makeCordCase([0], [0, 0, 0, 0.3, 0, 0, 0.8, 0, 0], { x: 3, y: -4, z: 0 });
    const obSolved = solveCatenaryRest(obOne, obLaid);
    // Unit gravity is (0.6, -0.8, 0); unequal segment lengths 0.3 and 0.5 -> end at (0.48, 2 - 0.64, 0).
    assert.ok(Math.abs(obSolved.places[3]! - 0.18) < 1e-12 && Math.abs(obSolved.places[4]! - (2 - 0.24)) < 1e-12);
    assert.ok(Math.abs(obSolved.places[6]! - 0.48) < 1e-12 && Math.abs(obSolved.places[7]! - (2 - 0.64)) < 1e-12);

    // 3. Rejected warm starts (closed cord or solid AABB obstruction) return original state unchanged.
    const closedCord: IAutoMovieRigLooseCord = {
      type: "cord", id: "loop", closed: true, radius: 0.005, density: 0.2, stretch: null, bend: 0, twist: 0, material: "hemp",
      rest: Float64Array.of(0, 0, 0, 0.3, 0, 0, 0.15, 0.3, 0),
      fixed: [{ link: "root", points: Uint32Array.of(0) }],
    };
    const closedRig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "c", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }], loose: [closedCord] },
      digest: "c", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    const closedOne = prepareLoose(createFindingReport("catenary-closed"), {
      bodies: [{ body: 0, rig: closedRig, loose: [0], shape: [], pieces: { body: 0, interval: { start: 0, end: 1 }, holder: -1, place: stillCurve("place", [0, 2, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) } }],
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, start: "settled", most: 1e7,
    });
    const closedLaid = createState(closedOne, layStart(closedOne, 0), 0, closedOne.rest);
    const closedSnapshot = closedLaid.places.slice();
    assert.equal(solveCatenaryRest(closedOne, closedLaid), closedLaid);
    assert.deepEqual(closedLaid.places, closedSnapshot);

    const blockedOne = prepareLoose(createFindingReport("catenary-blocked"), {
      bodies: extOne.props.bodies,
      led: [{
        body: 9, link: 0,
        solid: { kind: "box", id: "blocker", material: "stone", halfExtents: { x: 0.5, y: 0.5, z: 0.5 }, transform: { position: { x: 0, y: 1.3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        material: null,
        move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, start: "settled", most: 1e7,
    });
    const blockedLaid = createState(blockedOne, layStart(blockedOne, 0), 0, blockedOne.rest);
    const blockedSnap = blockedLaid.places.slice();
    assert.equal(solveCatenaryRest(blockedOne, blockedLaid), blockedLaid);
    assert.deepEqual(blockedLaid.places, blockedSnap);
  });

  test("solves an eligible plain cord per-strand even when an unrelated rigid body shares the scene (E3)", (): void => {
    const rest: number[] = [0, 0, 0, 0.25, 0, 0, 0.5, 0, 0, 0.75, 0, 0, 1.0, 0, 0];
    const { one: soloOne, laid: soloLaid } = makeCordCase([0, 4], rest);
    const soloSolved = solveCatenaryRest(soloOne, soloLaid);

    const rigidRig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "box",
        materials: [],
        links: [{
          id: "root",
          solids: [],
          mass: { mass: 2, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
        }],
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
      mass: null,
    };
    const mixedOne = prepareLoose(createFindingReport("catenary-mixed"), {
      ...soloOne.props,
      bodies: [
        ...soloOne.props.bodies,
        {
          body: 5,
          rig: rigidRig,
          loose: [],
          pieces: null,
          shape: [{ second: 0, centre: { x: 0, y: 0, z: 0 }, inertia: Float64Array.of(0.1, 0.1, 0.1, 0, 0, 0), inner: { x: 0, y: 0, z: 0 } }],
        },
      ],
    });
    assert.equal(mixedOne.rigids.length, 1);
    const mixedLaid = createState(mixedOne, layStart(mixedOne, 0), 0, mixedOne.rest);
    const mixedSolved = solveCatenaryRest(mixedOne, mixedLaid);
    assert.notEqual(mixedSolved, mixedLaid, "plain cord must still solve analytically alongside an unrelated rigid body");
    for (let i: number = 0; i < soloSolved.places.length; ++i)
      assert.ok(Math.abs(mixedSolved.places[i]! - soloSolved.places[i]!) < 1e-12);

    // Positive control: a cord with bend resistance is still skipped per-strand.
    const bentOne: typeof soloOne = { ...soloOne, bends: [[0, 1, 2, 0.5]] };
    assert.equal(solveCatenaryRest(bentOne, soloLaid), soloLaid);
  });

  test("settleLoose takes zero time steps for an exact hanging cord and still steps when a law acts (E2)", (): void => {
    const rest: number[] = [0, 0, 0, 0.25, 0, 0, 0.5, 0, 0, 0.75, 0, 0];
    const { one } = makeCordCase([0], rest);
    const budget: { left: number } = { left: 100_000 };
    const settled = settleLoose(one, budget);
    assert.equal(settled.rests, true);
    // Zero time steps ran, so the operation budget is completely untouched (old code stepped >= 30 frames).
    assert.equal(budget.left, 100_000);
    for (let i: number = 0; i <= 3; ++i) {
      assert.ok(Math.abs(settled.state.places[3 * i]!) < 1e-12);
      assert.ok(Math.abs(settled.state.places[3 * i + 1]! - (2 - 0.25 * i)) < 1e-12);
    }

    // Positive control: with an explicit settling duration, comeToRest still runs and consumes budget.
    const timedBudget: { left: number } = { left: 100_000 };
    const timedOne = prepareLoose(createFindingReport("catenary-timed"), {
      ...one.props,
      settling: 0.05,
    });
    const timed = settleLoose(timedOne, timedBudget);
    assert.ok(timedBudget.left < 100_000, "explicit settling duration must still step comeToRest");
    assert.equal(timed.state.places.length, settled.state.places.length);
  });

  test("solves taut 2-link V-cord via exact closed-form triangle (0 exp/log, exact status) and keeps N>=3 catenaries as unsettled warm starts", (): void => {
    // Exact auditor counterexample: two equal 0.5 m links pinned across 0.9996 m at equal heights, distance = 0.001.
    // True discrete center drop is sqrt(0.25 - 0.4998^2) ≈ 0.0141414 m (continuum drop ≈ 0.01225 m would err by 0.00189 m > 0.001).
    const trueDrop: number = Math.sqrt(0.25 - 0.4998 * 0.4998);
    const { one, laid } = makeCordCase([0, 2], [0, 0, 0, 0.4998, trueDrop, 0, 0.9996, 0, 0]);
    let expCalls: number = 0;
    let logCalls: number = 0;
    const status: { exact: boolean } = { exact: false };
    const solved = solveCatenaryRest(one, laid, status, {
      exp: (x) => {
        ++expCalls;
        return AutoMovieGeometryMath.exp(x);
      },
      log: (x) => {
        ++logCalls;
        return AutoMovieGeometryMath.log(x);
      },
    });
    assert.equal(expCalls, 0, "2-link exact triangle must use 0 exp calls");
    assert.equal(logCalls, 0, "2-link exact triangle must use 0 log calls");
    assert.equal(status.exact, true, "2-link discrete triangle is exact equilibrium");
    assert.ok(Math.abs(solved.places[3]! - 0.4998) < 1e-12, `mid x=${solved.places[3]}`);
    assert.ok(Math.abs((2 - solved.places[4]!) - trueDrop) < 1e-12, `mid drop=${2 - solved.places[4]!} vs ${trueDrop}`);

    // settleLoose skips stepping for the genuinely exact 2-link triangle while delivering exact drop.
    const triBudget: { left: number } = { left: 100_000 };
    const triSettled = settleLoose(one, triBudget);
    assert.equal(triSettled.rests, true);
    assert.equal(triBudget.left, 100_000);
    assert.ok(Math.abs((2 - triSettled.state.places[4]!) - trueDrop) < 1e-12);

    // N >= 3 inextensible 2-pin catenary is solved directly to exact discrete polygon equilibrium.
    const rest4: number[] = [0, 0, 0, 0.25, 0.3, 0, 0.5, 0.6, 0, 0.75, 0.3, 0, 1.0, 0, 0];
    const { one: multiOne, laid: multiLaid } = makeCordCase([0, 4], rest4);
    const multiStatus: { exact: boolean } = { exact: false };
    const multiSolved = solveCatenaryRest(multiOne, multiLaid, multiStatus);
    assert.equal(multiStatus.exact, true, "N >= 3 inextensible cord achieves certified discrete polygon equilibrium");
    for (let i: number = 0; i < 4; ++i) {
      const rx: number = rest4[3 * (i + 1)]! - rest4[3 * i]!;
      const ry: number = rest4[3 * (i + 1) + 1]! - rest4[3 * i + 1]!;
      const rz: number = rest4[3 * (i + 1) + 2]! - rest4[3 * i + 2]!;
      const expectedLen: number = Math.hypot(rx, ry, rz);
      const dx: number = multiSolved.places[3 * (i + 1)]! - multiSolved.places[3 * i]!;
      const dy: number = multiSolved.places[3 * (i + 1) + 1]! - multiSolved.places[3 * i + 1]!;
      const dz: number = multiSolved.places[3 * (i + 1) + 2]! - multiSolved.places[3 * i + 2]!;
      assert.ok(Math.abs(Math.hypot(dx, dy, dz) - expectedLen) < 1e-9, `segment ${i} length mismatch`);
    }
    const multiBudget: { left: number } = { left: 100_000 };
    const multiSettled = settleLoose(multiOne, multiBudget);
    assert.equal(multiSettled.rests, true);
    assert.equal(multiBudget.left, 100_000, "exact discrete polygon equilibrium needs zero time steps");

    // Extensible 2-pin cord must report status.exact = false so settleLoose steps to elastic equilibrium.
    const stretchOne = prepareLoose(createFindingReport("solveCatenaryRest-stretch"), {
      ...multiOne.props,
      bodies: multiOne.props.bodies.map((b) => ({
        ...b,
        rig: {
          ...b.rig,
          rig: {
            ...b.rig.rig,
            loose: b.rig.rig.loose!.map((part) => (part.type === "cord" ? { ...part, stretch: 500 } : part)),
          },
        },
      })),
    });
    const stretchLaid = createState(stretchOne, layStart(stretchOne, 0), 0, stretchOne.rest);
    const stretchStatus: { exact: boolean } = { exact: true };
    solveCatenaryRest(stretchOne, stretchLaid, stretchStatus);
    assert.equal(stretchStatus.exact, false, "extensible cord must remain warm start, not exact inextensible equilibrium");
    const stretchBudget: { left: number } = { left: 100_000 };
    settleLoose(stretchOne, stretchBudget);
    assert.ok(stretchBudget.left < 100_000, "settleLoose must step to settle extensible cord equilibrium");
  });

  test("counts exp/log work across ratios both sides of 3, unequal-height pins, and overflow fallback vs matched old seed/bracketing control", (): void => {
    /** Matched pre-optimization seed (`sqrt(6*(r-1))`) + unconditional doubling bracket + Newton to `1e-12`. */
    function oldRootExpCount(targetRatio: number): number {
      let expCount: number = 0;
      const sinh = (x: number): number => {
        ++expCount;
        const e: number = AutoMovieGeometryMath.exp(x);
        return 0.5 * (e - 1 / e);
      };
      let low: number = 0;
      let high: number = Math.max(Math.sqrt(6 * (targetRatio - 1)), 1e-4);
      while (sinh(high) < targetRatio * high && high < 700) {
        low = high;
        high *= 2;
      }
      let z: number = 0.5 * (low + high);
      for (let iter: number = 0; iter < 50; ++iter) {
        ++expCount;
        const e: number = AutoMovieGeometryMath.exp(z);
        const inv: number = 1 / e;
        const f: number = 0.5 * (e - inv) - targetRatio * z;
        const df: number = 0.5 * (e + inv) - targetRatio;
        if (Math.abs(f) <= 1e-12 * targetRatio * Math.max(1, z)) break;
        if (f < 0) low = z;
        else high = z;
        const cand: number = df > 0 ? z - f / df : 0;
        z = cand > low && cand < high ? cand : 0.5 * (low + high);
      }
      return expCount;
    }

    // Ratios strictly below 3 (1.1, 1.5, 2.5) and strictly above 3 (3.5, 10, 50) on a 4-link level cord (3 interior pts).
    for (const targetRatio of [1.1, 1.5, 2.5, 3.5, 10, 50]) {
      const span: number = 1;
      const halfDrop: number = 0.5 * Math.sqrt(targetRatio * targetRatio - 1);
      const rest: number[] = [
        0, 0, 0,
        0.25 * span, 0.5 * halfDrop, 0,
        0.5 * span, halfDrop, 0,
        0.75 * span, 0.5 * halfDrop, 0,
        span, 0, 0,
      ];
      const { one, laid } = makeCordCase([0, 4], rest);
      let expCalls: number = 0;
      let logCalls: number = 0;
      const solved = solveCatenaryRest(one, laid, undefined, {
        exp: (x) => {
          ++expCalls;
          return AutoMovieGeometryMath.exp(x);
        },
        log: (x) => {
          ++logCalls;
          return AutoMovieGeometryMath.log(x);
        },
      });
      // Level pins reuse expZ/invZ with 0 extra exp calls and 0 extra tParam log calls:
      // expCalls === root Newton exp calls; logCalls === 3 interior asinh + (targetRatio >= 3 ? 2 : 0).
      const oldExp: number = oldRootExpCount(targetRatio);
      assert.ok(
        expCalls < oldExp,
        `ratio=${targetRatio}: new exp=${expCalls} must be strictly < old=${oldExp}`,
      );
      assert.equal(logCalls, 3 + (targetRatio >= 3 ? 2 : 0), `ratio=${targetRatio}: unexpected log count ${logCalls}`);
      // Independent bisection verifies mid-sag within caller distance tolerance (0.001 m).
      let lo: number = 1e-6;
      let hi: number = 100;
      for (let it: number = 0; it < 80; ++it) {
        const mid: number = 0.5 * (lo + hi);
        if (Math.sinh(mid) / mid < targetRatio) lo = mid;
        else hi = mid;
      }
      const zRef: number = 0.5 * (lo + hi);
      const aRef: number = span / (2 * zRef);
      const expectedSag: number = aRef * (Math.cosh(zRef) - 1);
      const actualSag: number = 2 - solved.places[7]!;
      assert.ok(
        Math.abs(actualSag - expectedSag) <= 0.001,
        `ratio=${targetRatio}: sag=${actualSag} vs ref=${expectedSag}`,
      );
    }

    // Unequal-height pins (dh = 0.8, deltaY = 0.4, 4 links of total length 1.5 m).
    const unequalRest: number[] = [
      0, 0, 0,
      0.2, 0.35, 0,
      0.4, 0.7, 0,
      0.6, 0.55, 0,
      0.8, 0.4, 0,
    ];
    const { one: uOne, laid: uLaid } = makeCordCase([0, 4], unequalRest);
    let uExp: number = 0;
    let uLog: number = 0;
    const uSolved = solveCatenaryRest(uOne, uLaid, undefined, {
      exp: (x) => {
        ++uExp;
        return AutoMovieGeometryMath.exp(x);
      },
      log: (x) => {
        ++uLog;
        return AutoMovieGeometryMath.log(x);
      },
    });
    assert.ok(uExp <= 6, `unequal-height pins took ${uExp} exp calls`);
    assert.equal(uLog, 4, "unequal-height pins: 1 tParam log + 3 interior asinh logs");
    assert.ok(Math.abs(uSolved.places[0]!) < 1e-12 && Math.abs(uSolved.places[1]! - 2) < 1e-12);
    assert.ok(Math.abs(uSolved.places[12]! - 0.8) < 1e-12 && Math.abs(uSolved.places[13]! - 2.4) < 1e-12);
    assert.ok(uSolved.places[7]! < 2, "unequal-height midpoint hangs below lower pin");

    // Overflow fallback: huge cord length (1e200) whose square overflows Infinity leaves state unchanged and status.exact = false.
    const { one: ovOne, laid: ovLaid } = makeCordCase([0, 4], [0, 0, 0, 0.25, 1e200, 0, 0.5, 2e200, 0, 0.75, 1e200, 0, 1, 0, 0]);
    const ovSnap = ovLaid.places.slice();
    const ovStatus: { exact: boolean } = { exact: true };
    const ovSolved = solveCatenaryRest(ovOne, ovLaid, ovStatus);
    assert.equal(ovStatus.exact, false);
    assert.deepEqual(ovSolved.places, ovSnap);
  });
});
