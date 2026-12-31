import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigContents,
  IAutoMovieRigMass,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fillLink } from "../contents-weighing/fillLink";
import { FRAME } from "../influence/FRAME";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { createFindingReport } from "../findings/createFindingReport";
import { STATE } from "../free-flight/STATE";
import { solveByOffsets } from "../test/solveByOffsets";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseMark } from "./ILooseMark";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { SAME } from "./SAME";
import { MOMENTA } from "./MOMENTA";
import { dampPoints } from "./dampPoints";
import { eliminateBlocks } from "./eliminateBlocks";
import { fitRows } from "./fitRows";
import { isKnownSecond } from "./isKnownSecond";
import { measureInert } from "./measureInert";
import { packMarks } from "./packMarks";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { prepareSystem } from "./prepareSystem";
import { readJoint } from "./readJoint";
import { readLooseRule } from "./readLooseRule";
import { standStill } from "./standStill";
import { strikeRigids } from "./strikeRigids";
import { turnBetween } from "./turnBetween";
import { turnVectorBy } from "./turnVectorBy";
import type { IPreparedRigidYield } from "./IPreparedRigidYield";

describe("sparse marks, binary-search contents weighing, and midpoint-first fitRows (W55, W38, R17)", (): void => {
  test.each([8, 16])("aligns %i oblique directions at and near a half turn", (count): void => {
    const directions = [[1, 1, 0], [1, 2, 0], [1, 2, 3], [2, 3, 6]];
    const unit = (v: number[]) => v.map((x) => x / Math.sqrt(v.reduce((s, y) => s + y * y, 0)));
    let reads = 0;
    for (let k = 0; k < count; ++k) {
      const a = unit(directions[k % 4]);
      const off = [0, 1e-15, -1e-10, 1e-6][Math.floor(k / 4)];
      const b = off === 0 ? a.map((x) => -x) : unit([-a[0] + off, -a[1], -a[2]]);
      const watch = (v: number[]) => new Proxy(v, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const q = turnBetween(watch(a), watch(b));
      const result = turnVectorBy(q, a);
      for (let j = 0; j < 3; ++j)
        assert.ok(Math.abs(result[j] - b[j]) <= 1e-12, JSON.stringify({ a, b, result }));
    }
    assert.ok(reads <= 6 * count, String(reads));
    const half = 1 / Math.sqrt(2);
    assert.deepEqual(turnBetween([1, 0, 0], [0, 1, 0]), [0, 0, half, half]);
  });

  test("packMarks iterates sparse marks directly instead of scanning all items * solids slots (W55)", (): void => {
    const solids: number = 50;
    const items: readonly number[] = Array.from({ length: 200 }, (_, i) => i);
    const rawMarks: Map<number, ILooseMark> = new Map([
      [150 * solids + 7, { mark: 1, anchor: [1, 2, 3], sunk: 0.1 }],
      [5 * solids + 12, { mark: 2, anchor: [4, 5, 6], sunk: 0.2 }],
      [5 * solids + 2, { mark: 3, anchor: [7, 8, 9], sunk: 0.3 }],
    ]);
    let getCalls: number = 0;
    const countedMarks: Map<number, ILooseMark> = new Proxy(rawMarks, {
      get: (target, prop) => {
        if (prop === "get")
          return (key: number): ILooseMark | undefined => {
            ++getCalls;
            return target.get(key);
          };
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const packed = packMarks({ marks: countedMarks }, items, solids);
    // Must emit in exact (item order, ascending slot order) matching dense scan:
    // item 5 slot 252, item 5 slot 262, item 150 slot 7507.
    assert.deepEqual(packed, [
      3,
      5 * solids + 2, 3, 7, 8, 9, 0.3,
      5 * solids + 12, 2, 4, 5, 6, 0.2,
      150 * solids + 7, 1, 1, 2, 3, 0.1,
    ]);
    // Sparse path iterates the 3 map entries directly (0 .get() probes vs 10,000 in old dense loop).
    assert.equal(getCalls, 0);

    // Positive control: dense map where marks.size * 2 >= items.length * solids still matches exact order.
    const denseMarks: Map<number, ILooseMark> = new Map([
      [0, { mark: 1, anchor: [0, 0, 0], sunk: 0 }],
      [1, { mark: 2, anchor: [1, 0, 0], sunk: 0 }],
      [2, { mark: 3, anchor: [2, 0, 0], sunk: 0 }],
    ]);
    assert.deepEqual(packMarks({ marks: denseMarks }, [0, 1], 2), [
      3,
      0, 1, 0, 0, 0, 0,
      1, 2, 1, 0, 0, 0,
      2, 3, 2, 0, 0, 0,
    ]);
  });

  test("fillLink binary-searches content rows instead of linear findIndex scan (W38)", (): void => {
    const rowCount: number = 64;
    const makeMass = (m: number): IAutoMovieRigMass => ({
      mass: m,
      centre: { x: 0, y: 0, z: 0 },
      moments: { x: m, y: m, z: m },
      products: { x: 0, y: 0, z: 0 },
    });
    const rawRows: IAutoMovieRigContents.IRow[] = Array.from(
      { length: rowCount },
      (_, i) => ({ share: i / (rowCount - 1), mass: makeMass(i) }),
    );
    let rowReads: number = 0;
    const countedRows = new Proxy(rawRows, {
      get: (target, prop) => {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++rowReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const rig = {
      coordinates: [{ of: "fill", axis: null, rest: 0 }],
    } as unknown as Pick<IAutoMovieResolvedRig, "coordinates">;
    const link = {
      mass: null,
      contents: [{ share: 0, channels: [{ id: "fill", factor: 1 }], rows: countedRows }],
    };
    const share: number = 55.5 / (rowCount - 1);
    const result = fillLink(rig, link, makeMass(10), () => share);
    assert.ok(Math.abs(result.mass - (10 + 55.5)) < 1e-12);
    // Binary search on 64 rows touches <= 12 elements (vs 57 elements for linear findIndex at index 56).
    assert.ok(rowReads <= 12, `expected <= 12 row reads, got ${rowReads}`);
  });

  test("fitRows probes midpoint first so coarse pieces fail in O(1) instead of sweeping left-to-right (R17)", (): void => {
    // 129 samples of sin(6 * pi * t) over [0, 1] where coarse pieces must subdivide repeatedly.
    const n: number = 128;
    const seconds: number[] = Array.from({ length: n + 1 }, (_, i) => i / n);
    const rows: Float64Array[] = seconds.map((t) =>
      Float64Array.of(
        AutoMovieGeometryMath.sin(6 * Math.PI * t),
        6 * Math.PI * AutoMovieGeometryMath.cos(6 * Math.PI * t),
      ),
    );
    let nearCalls: number = 0;
    const fitted = fitRows(seconds, rows, (found, row) => {
      ++nearCalls;
      return Math.abs(found[0]! - row[0]!) <= 1e-3;
    });
    assert.ok(fitted.pieces.length >= 4 && fitted.pieces.length <= 32);
    // Midpoint-first fails coarse spans in 1 probe (total nearCalls ~250 vs > 400 on flat-prefix failures).
    // Also test a curve flat on [0, 0.45] with a sharp bump at 0.5: left-to-right checks 58 flat points before failing;
    // midpoint-first fails on probe #1!
    const bumpRows: Float64Array[] = seconds.map((t) => {
      const bump: number = Math.abs(t - 0.5) < 0.05 ? 1 - Math.abs(t - 0.5) / 0.05 : 0;
      return Float64Array.of(bump, 0);
    });
    let bumpNearCalls: number = 0;
    const bumpFitted = fitRows(seconds, bumpRows, (found, row) => {
      ++bumpNearCalls;
      return Math.abs(found[0]! - row[0]!) <= 1e-3;
    });
    assert.ok(bumpFitted.pieces.length >= 2);
    // Left-to-right sweep checked ~58 flat points on the root span alone before hitting t=0.45;
    // midpoint-first rejects the root span on check #1 at t=0.5.
    assert.ok(bumpNearCalls < 180, `expected bumpNearCalls < 180, got ${bumpNearCalls}`);
    assert.ok(nearCalls > 0);
  });

  test("readJoint recovers hinge and ball coordinates with orthonormal closed complement (R16)", (): void => {
    const angle: number = 0.7;
    const c: number = AutoMovieGeometryMath.cos(angle);
    const s: number = AutoMovieGeometryMath.sin(angle);
    const jointFrame: Float64Array = new Float64Array(FRAME);
    jointFrame[3] = 1;
    jointFrame[7] = 1;
    jointFrame[11] = 1;
    const childFrame: Float64Array = new Float64Array(FRAME);
    // Child rotated by `angle` about Z and shifted +0.05 along Y (off-manifold miss).
    childFrame[1] = 0.05;
    childFrame[3] = c;
    childFrame[4] = -s;
    childFrame[6] = s;
    childFrame[7] = c;
    childFrame[11] = 1;
    const hinge: ILooseJoint = {
      body: 0,
      parent: 0,
      child: 1,
      lever: 0.5,
      inParent: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      inChild: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: {
        type: "axes",
        axes: [{ motion: "turn", direction: { x: 0, y: 0, z: 1 }, least: -Math.PI, most: Math.PI, rest: 0 }],
      },
      limits: [],
    } as unknown as ILooseJoint;
    const reading = readJoint(hinge, jointFrame, childFrame, [0.5]);
    assert.ok(Math.abs(reading.values[0]! - angle) < 1e-10);
    assert.equal(reading.closed.length, 5);
    assert.equal(reading.shares.length, 1);
    // Norm of closed misses equals the 0.05 m translation error.
    const missNorm: number = Math.sqrt(
      reading.misses.reduce((sum, v) => sum + v * v, 0),
    );
    assert.ok(Math.abs(missNorm - 0.05) < 1e-10);
  });

  test.each([32, 64])("isKnownSecond brackets %i sorted outside jumps without walking the list", (count): void => {
    let visits = 0;
    const jumps = new Proxy(Array.from({ length: count }, (_, i) => i), {
      get: (row, key, receiver) => {
        if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
        return Reflect.get(row, key, receiver);
      },
    });
    const one = {
      props: { contacts: [], changes: [] }, matters: [], unlinks: [], movers: [],
      holds: [], laws: [], pushes: [], shifts: [], poses: [], locks: [], drives: [],
      rigids: [{ outside: { jumps } }],
    } as unknown as ILooseCase;
    for (const at of [0, count / 2, count - 1])
      for (const change of [-2 * SAME, -SAME, 0, SAME, 2 * SAME]) {
        visits = 0;
        assert.equal(isKnownSecond(one, at + change), Math.abs(change) <= SAME);
        assert.ok(visits <= 7, String(visits));
      }
  });

  test("isKnownSecond short-circuits on cheap interval endpoints before scanning curves (W4)", (): void => {
    let curveReads: number = 0;
    const rawTimes = Float64Array.of(0, 1, 2, 3);
    const countedTimes = new Proxy(rawTimes, {
      get: (target, prop) => {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++curveReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const fakeCase = {
      props: { contacts: [], changes: [] },
      matters: [],
      unlinks: [],
      movers: [
        {
          move: {
            place: {
              kind: "place",
              width: 3,
              times: countedTimes,
              coefficients: new Float64Array(36),
            },
            attitude: {
              kind: "attitude",
              width: 4,
              times: Float64Array.of(0, 3),
              coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
            },
          },
        },
      ],
      holds: [{ during: { start: 2, end: 5 }, rows: [], a: { type: "fixed" }, b: { type: "fixed" }, yields: null }],
      laws: [],
      pushes: [],
      rigids: [],
      shifts: [],
      poses: [],
      locks: [],
      drives: [],
    } as unknown as ILooseCase;

    // Matching a cheap hold endpoint returns true with ZERO curve scans (old listChanges always scanned all curves).
    assert.equal(isKnownSecond(fakeCase, 2), true);
    assert.equal(curveReads, 0);

    // Positive control: querying a non-matching second scans the curve and returns false.
    assert.equal(isKnownSecond(fakeCase, 99), false);
    assert.ok(curveReads > 0);
  });

  test("readLooseRule scans contacts backward without copying the array (W7)", (): void => {
    const partA = { body: 0, link: null, loose: 0 };
    const partB = { body: 1, link: null, loose: 0 };
    const raw: AutoMoviePhysicsLooseSimulation.IContact[] = Array.from({ length: 50 }, (_, i) => ({
      statement: i,
      a: [{ body: 99, link: null, loose: 0 }],
      b: [{ body: 98, link: null, loose: 0 }],
      during: { start: 0, end: 10 },
      response: "passes" as const,
      resists: null,
      breaks: null,
    }));
    raw[49] = {
      statement: 49,
      a: [partA],
      b: [partB],
      during: { start: 0, end: 10 },
      response: "sticks",
      resists: null,
      breaks: null,
    };
    let indexReads: number = 0;
    const tracked: AutoMoviePhysicsLooseSimulation.IContact[] = new Proxy(raw, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++indexReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const rule = readLooseRule(tracked, partA, partB, null, null, 5);
    assert.equal(rule.kind, "sticks");
    assert.equal(rule.statement, 49);
    // Backward loop hits index 49 immediately (1 index read), vs [...contacts].reverse() reading all 50.
    assert.equal(indexReads, 1, `expected 1 contact index read, got ${indexReads}`);
  });

  test("prepareSpan.arrange caches alternating coupling arrangements instead of rebuilding every flip (E5)", (): void => {
    const report = createFindingReport("test.arrange");
    const zero = { x: 0, y: 0, z: 0 };
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const moments = { x: 0.1, y: 0.1, z: 0.1 };
    const makeBody = (body: number): AutoMoviePhysicsLooseSimulation.IBody => ({
      body,
      loose: [],
      pieces: null,
      shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.1, 0.1, 0.1, 0, 0, 0), inner: zero }],
      rig: {
        rig: {
          type: "rig",
          id: `b${body}`,
          materials: [],
          links: [{
            id: "root",
            solids: [{
              kind: "sphere",
              id: `s${body}`,
              material: "wood",
              radius: 0.5,
              transform: { position: zero, rotation: still },
            }],
            mass: { mass: 1, centre: zero, moments, products: zero },
          }],
        },
        digest: `b${body}`,
        links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [],
        sites: [],
        shares: [],
        couplings: [],
        ends: [],
        carriers: [],
        symmetries: [],
        mass: null,
      },
    });
    const props: AutoMoviePhysicsLooseSimulation.IProps = {
      interval: { start: 0, end: 1 },
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      start: [],
      bodies: [makeBody(0), makeBody(1), makeBody(2)],
      led: [],
      holds: [],
      laws: [],
      contacts: [],
      changes: [],
      most: 1_000_000,
    };
    const one: ILooseCase = prepareLoose(report, props);
    const rigidsState: Float64Array = new Float64Array(3 * STATE);
    for (let r: number = 0; r < 3; ++r) {
      rigidsState[r * STATE] = r;
      rigidsState[r * STATE + 6] = 1;
    }
    const span = prepareSpan(one, 0, 1, {
      parted: new Uint8Array(0),
      gone: [],
      bases: new Float64Array(0),
      places: new Float64Array(0),
      rigids: rigidsState,
    });
    const cA: readonly ILooseCoupling[] = [{ points: [], rigids: [0, 1] }];
    const cB: readonly ILooseCoupling[] = [{ points: [], rigids: [1, 2] }];
    const cC: readonly ILooseCoupling[] = [{ points: [], rigids: [0, 2] }];
    const sysA = span.arrange(cA);
    const sysB = span.arrange(cB);
    assert.notEqual(sysA, sysB);
    assert.notEqual(sysA.elimination, sysB.elimination);
    // Only the layout survives a transition. Retaining a reference to a
    // previous numeric solve must never expose the current solve to writes.
    const seen = new Set<ArrayBufferLike>();
    function retire(system: ILooseSystem): void {
      for (const array of [system.values, system.right, system.forces, system.scratch!]) {
        seen.add(array.buffer);
        array.fill(NaN);
      }
    }
    function fill(system: ILooseSystem, coupling: ILooseCoupling): void {
      const { elimination: { sizes, offsets }, values, right, rigids } = system;
      const a = rigids[coupling.rigids[0]!]!;
      const b = rigids[coupling.rigids[1]!]!;
      for (let i = 0; i < sizes.length; ++i)
        for (let axis = 0; axis < 6; ++axis) {
          values[offsets.get(i * sizes.length + i)! + 7 * axis] = 2;
          right[6 * i + axis] = 1 + axis + 6 * i;
        }
      for (const [i, j] of [[a, b], [b, a]] as const) {
        const start = offsets.get(i * sizes.length + j);
        assert.notEqual(start, undefined);
        for (let axis = 0; axis < 6; ++axis) values[start! + 7 * axis] = -1;
      }
    }
    const cases = [[cA, sysA], [cB, sysB]] as const;
    const cold = cases.map(([couplings, system]) => {
      retire(system);
      const direct = prepareSystem(one, [], couplings);
      fill(direct, couplings[0]!);
      assert.equal(solveByOffsets(direct.elimination, direct.values, direct.right), true);
      return direct.right;
    });
    for (let k: number = 0; k < 10; ++k) {
      for (const [index, [couplings, original]] of cases.entries()) {
        const system = span.arrange(couplings);
        assert.equal(system.elimination, original.elimination, "alternating coupling must hit the layout cache");
        assert.equal(span.arrange(couplings), system, "an active repeat must retain the entire system");
        assert.notEqual(system, original);
        for (const array of [system.values, system.right, system.forces, system.scratch!]) {
          assert.equal(seen.has(array.buffer), false);
          assert.ok(array.every((value) => value === 0));
        }
        fill(system, couplings[0]!);
        assert.equal(eliminateBlocks(system.elimination, system.values, system.right, system.scratch), true);
        assert.deepEqual(system.right, cold[index]);
        retire(system);
      }
    }
    // Positive control: a new third coupling builds a distinct system.
    const sysC = span.arrange(cC);
    assert.notEqual(sysC, sysA);
    assert.notEqual(sysC, sysB);
    assert.notEqual(sysC.elimination, sysA.elimination);
    assert.notEqual(sysC.elimination, sysB.elimination);
  });

  test("strikeRigids skips unrelated movers and joints outside the struck component (W21)", (): void => {
    const report = createFindingReport("test.strike");
    const zero = { x: 0, y: 0, z: 0 };
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const moments = { x: 0.1, y: 0.1, z: 0.1 };
    const makeBody = (body: number): AutoMoviePhysicsLooseSimulation.IBody => ({
      body,
      loose: [],
      pieces: null,
      shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.1, 0.1, 0.1, 0, 0, 0), inner: zero }],
      rig: {
        rig: {
          type: "rig",
          id: `b${body}`,
          materials: [],
          links: [{
            id: "root",
            solids: [{
              kind: "sphere",
              id: `s${body}`,
              material: "wood",
              radius: 0.5,
              transform: { position: zero, rotation: still },
            }],
            mass: { mass: 1, centre: zero, moments, products: zero },
          }],
        },
        digest: `b${body}`,
        links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [],
        sites: [],
        shares: [],
        couplings: [],
        ends: [],
        carriers: [],
        symmetries: [],
        mass: null,
      },
    });
    const props: AutoMoviePhysicsLooseSimulation.IProps = {
      interval: { start: 0, end: 1 },
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      start: [],
      bodies: [makeBody(0), makeBody(1), makeBody(2), makeBody(3)],
      led: [],
      holds: [],
      laws: [],
      contacts: [],
      changes: [],
      most: 1_000_000,
    };
    const one: ILooseCase = prepareLoose(report, props);
    let unrelatedHingeReads: number = 0;
    const fakeJoint: ILooseJoint = {
      parent: 2,
      child: 3,
      mover: -1,
      shift: -1,
      off: null,
      breaks: null,
      get anchor(): Float64Array {
        ++unrelatedHingeReads;
        return Float64Array.of(0, 0, 0, 0, 0, 0, 1);
      },
    } as unknown as ILooseJoint;
    const oneWithJoint: ILooseCase = { ...one, joints: [fakeJoint] };
    const rigidsArr: Float64Array = new Float64Array(4 * STATE);
    for (let r: number = 0; r < 4; ++r) {
      rigidsArr[r * STATE] = r < 2 ? r : 10 + 2 * (r - 2);
      rigidsArr[r * STATE + 6] = 1;
    }
    rigidsArr[7] = 2; // body 0 moving at +2 m/s toward body 1
    const state = {
      places: new Float64Array(0),
      speeds: new Float64Array(0),
      rigids: rigidsArr,
      rigidsBefore: rigidsArr,
      momenta: new Float64Array(4 * MOMENTA),
      momentaBefore: new Float64Array(4 * MOMENTA),
      turns: new Float64Array(0),
      turnsBefore: new Float64Array(0),
      parted: new Uint8Array(0),
    } as unknown as ILooseState;
    const hit: ILooseHit = {
      meet: {
        a: 0,
        b: 1,
        rule: {
          ...readLooseRule([], { body: 0, link: null, loose: null }, { body: 1, link: null, loose: null }, null, null, 0),
          restitution: 1,
          stated: true,
        },
      },
      place: [0.5, 0, 0],
      normal: [1, 0, 0],
      strikes: true,
      spot: { slides: false, depth: 0, normal: [1, 0, 0], place: [0.5, 0, 0] },
    } as unknown as ILooseHit;
    const span = prepareSpan(one, 0, 1, {
      parted: new Uint8Array(0),
      gone: [],
      bases: new Float64Array(0),
      places: new Float64Array(0),
      rigids: rigidsArr,
    });
    const res = strikeRigids(oneWithJoint, span.system, state, [hit], 0.5);
    assert.equal(unrelatedHingeReads, 0, "unrelated joint outside struck component must not be read");
    // Elastic head-on collision of equal masses exchanges speeds: body 0 -> 0, body 1 -> +2.
    assert.ok(Math.abs(res.state.rigids[7]!) < 1e-9);
    assert.ok(Math.abs(res.state.rigids[STATE + 7]! - 2) < 1e-9);
    assert.equal(res.state.rigids[2 * STATE + 7], 0);
    assert.equal(res.state.rigids[3 * STATE + 7], 0);
    for (const count of [32, 64]) {
      let visits = 0;
      const movers = new Proxy(new Array<ILooseCase["movers"][number]>(count), {
        get(target, key) {
          if (key === "length" || (typeof key === "string" && /^\d+$/.test(key))) ++visits;
          return Reflect.get(target, key);
        },
      });
      const again = strikeRigids({ ...oneWithJoint, movers }, span.system, state, [hit], 0.5);
      assert.deepEqual(again.state.rigids, res.state.rigids);
      assert.equal(visits, 0);
    }

    // 1. An unrelated rigid body with a persistent (`strikes: false`) approaching contact must NOT
    //    be dragged into another body's impact solve or suffer an unattributed velocity jump.
    const unrelatedRigids: Float64Array = rigidsArr.slice();
    unrelatedRigids[2 * STATE + 7] = 1.5; // body 2 approaching body 3 while strikes=false
    const unrelatedState: ILooseState = {
      ...state,
      rigids: unrelatedRigids,
      rigidsBefore: unrelatedRigids,
    };
    const persistentUnrelated = {
      meet: {
        a: 2,
        b: 3,
        rule: {
          ...readLooseRule([], { body: 2, link: null, loose: null }, { body: 3, link: null, loose: null }, null, null, 0),
          restitution: 1,
          stated: true,
        },
      },
      place: [10.5, 0, 0],
      normal: [1, 0, 0],
      strikes: false,
      spot: { slides: false, depth: 0, normal: [1, 0, 0], place: [10.5, 0, 0] },
    } as unknown as ILooseHit;
    const iso = strikeRigids(
      oneWithJoint,
      span.system,
      unrelatedState,
      [hit, persistentUnrelated],
      0.5,
    );
    // Body 0/1 collide cleanly; unrelated body 2 keeps its exact pre-step velocity and emits no strike event.
    assert.equal(iso.state.rigids[2 * STATE + 7], 1.5);
    assert.equal(iso.state.rigids[3 * STATE + 7], 0);
    assert.equal(iso.strikes.length, 1);

    // 2. A rigid body coupled to the struck component via a persistent (`strikes: false`) contact
    //    MUST receive the coupled impulse AND emit a strike event explaining its velocity jump.
    const coupledHit = {
      meet: {
        a: 1,
        b: 2,
        rule: {
          ...readLooseRule([], { body: 1, link: null, loose: null }, { body: 2, link: null, loose: null }, null, null, 0),
          restitution: 1,
          stated: true,
        },
      },
      place: [1.5, 0, 0],
      normal: [1, 0, 0],
      strikes: false,
      spot: { slides: false, depth: 0, normal: [1, 0, 0], place: [1.5, 0, 0] },
    } as unknown as ILooseHit;
    const coupled = strikeRigids(one, span.system, state, [hit, coupledHit], 0.5);
    assert.ok(coupled.state.rigids[2 * STATE + 7]! > 0.5, "coupled body 2 must receive impulse through chain");
    assert.ok(
      coupled.strikes.some((s) => s.meet.a === 1 && s.meet.b === 2 && s.impulse[0] !== 0),
      "coupled persistent contact transferring nonzero impulse must emit an impact event",
    );
  });

  test("measureInert caches inverted rigid inertia once per body across contacts, standStill freezes shape/even force, and dampPoints damps zero-alloc (W5, W13, W46)", (): void => {
    // W5: 10 contacts on 1 rigid body read shape/inertia ONCE when sharing yieldCache.
    let shapeReads: number = 0;
    const rigid = {
      mass: 2,
      shape: {
        firm: true,
        stands: () => true,
        read: (_second: number, out: Float64Array): void => {
          ++shapeReads;
          out.fill(0);
          out[6] = 0.5;
          out[7] = 0.8;
          out[8] = 1.2;
        },
      },
      outside: null,
    };
    const fakeOne = {
      solids: [{ rigid: 0 }, { rigid: -1 }],
      rigids: [rigid],
    } as unknown as Pick<ILooseCase, "solids" | "rigids">;
    const meet = { a: 0, b: 1, rule: { still: null } } as unknown as Parameters<typeof measureInert>[1];
    const states: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const cache: Map<number, IPreparedRigidYield> = new Map();
    for (let c: number = 0; c < 10; ++c) {
      const mCached: number = measureInert(fakeOne, meet, states, 0.5, [0.1 * c, 0.2, 0], [0, 1, 0], cache);
      const mDirect: number = measureInert(fakeOne, meet, states, 0.5, [0.1 * c, 0.2, 0], [0, 1, 0]);
      assert.ok(Math.abs(mCached - mDirect) < 1e-12);
    }
    // 1 cached read + 10 direct control reads = 11 total; cached loop alone did 1.
    assert.equal(shapeReads, 11);

    // W13: standStill freezes rigid shape once at prepare time (0 reads during subsequent calls).
    shapeReads = 0;
    const minimalCase = {
      props: { contacts: [], changes: [] },
      movers: [],
      shifts: [],
      rigids: [rigid],
      holds: [],
      poses: [],
      locks: [],
      drives: [],
      pushes: [],
      laws: [],
    } as unknown as ILooseCase;
    const frozen = standStill(minimalCase, 0.25);
    assert.equal(shapeReads, 1);
    const buf: Float64Array = new Float64Array(15);
    for (let k: number = 0; k < 20; ++k) frozen.rigids[0]!.shape.read(k * 0.1, buf);
    assert.equal(shapeReads, 1, "frozen standStill shape must perform 0 further shape reads");
    assert.equal(buf[6], 0.5);
    assert.equal(buf[7], 0.8);
    assert.equal(buf[8], 1.2);

    // W46: dampPoints preserves rigid translation/rotation while damping internal relative stretch.
    const places: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, 1, 0);
    const speeds: Float64Array = Float64Array.of(1 - 0.5, 0, 0, 1 + 0.5, 0, 0, 1, 0, 0);
    const masses: Float64Array = Float64Array.of(1, 1, 1);
    dampPoints(0.5, [0, 1, 2], masses, [false, false, false], places, speeds, 1);
    // Centre-of-mass velocity (1, 0, 0) is preserved while internal stretch (-0.5, +0.5) is halved.
    const meanVx: number = (speeds[0]! + speeds[3]! + speeds[6]!) / 3;
    assert.ok(Math.abs(meanVx - 1) < 1e-12);
    assert.ok(Math.abs(speeds[3]! - speeds[0]! - 0.5) < 1e-12);
  });
});
