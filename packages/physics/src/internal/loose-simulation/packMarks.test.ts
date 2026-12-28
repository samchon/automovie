import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigContents,
  IAutoMovieRigMass,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fillLink } from "../contents-weighing/fillLink";
import { FRAME } from "../influence/FRAME";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseMark } from "./ILooseMark";
import { fitRows } from "./fitRows";
import { isKnownSecond } from "./isKnownSecond";
import { packMarks } from "./packMarks";
import { readJoint } from "./readJoint";

describe("sparse marks, binary-search contents weighing, and midpoint-first fitRows (W55, W38, R17)", (): void => {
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
        Math3.sin(6 * Math.PI * t),
        6 * Math.PI * Math3.cos(6 * Math.PI * t),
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
    const c: number = Math3.cos(angle);
    const s: number = Math3.sin(angle);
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
});
