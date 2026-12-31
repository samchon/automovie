import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { IClearanceGround } from "./IClearanceGround";
import type { IClearancePair } from "./IClearancePair";
import { boundPairWidth } from "./boundPairWidth";
import { boxesStayApart } from "./boxesStayApart";
import { turnDirection } from "./turnDirection";

const STILL = { x: 0, y: 0, z: 0, w: 1 };

test.each([8, 16])("clearance shares packed rotations across %i offset frames", (count): void => {
  const frames = new Float64Array(7 * count);
  for (let k = 0; k < count; ++k) {
    const at = 7 * k;
    frames.set([k, 2, 3, 0.5, 0.5, 0.5, 0.5], at);
    const out = frames.subarray(at, at + 3);
    turnDirection(frames, at, 1, k, 2, 3, out);
    assert.deepEqual([...out], [3, k, 2]);
    turnDirection(frames, at, -1, out[0], out[1], out[2], out);
    assert.deepEqual([...out], [k, 2, 3]);
  }
  assert.equal(turnDirection, AutoMovieGeometryRigidTransform.turnPlaced);
});

function makeBoxHull(hx: number, hy: number, hz: number): Float64Array {
  const out: number[] = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) out.push(sx * hx, sy * hy, sz * hz, 0);
  return Float64Array.from(out);
}

function makeBoxSolid(id: string, hx: number, hy: number, hz: number): Exclude<IAutoMovieRigSolid, { readonly kind: "mesh" | "terrain" }> {
  return {
    id,
    kind: "box",
    material: "stone",
    halfExtents: { x: hx, y: hy, z: hz },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
  };
}

describe("boundPairWidth and boxesStayApart single-pass projection (C5)", (): void => {
  test("boundPairWidth with reverseWidths matches separate +normal and -normal calls bit-for-bit", (): void => {
    const hullA = makeBoxHull(0.4, 0.3, 0.2);
    const hullB = makeBoxHull(0.25, 0.35, 0.5);
    const pair: IClearancePair = {
      number: 0,
      type: "apart",
      gap: 0,
      balls: new Float64Array(8),
      common: 2,
      read: null,
      a: {
        link: 0,
        ball: Float64Array.of(0, 0, 0, 0.6),
        hull: hullA,
        span: 0.6,
        axes: null,
        spins: false,
        solids: [{ type: "convex", corners: {} as never, spread: 0, solid: makeBoxSolid("a", 0.4, 0.3, 0.2) }],
      },
      b: {
        link: 1,
        ball: Float64Array.of(0, 0, 0, 0.7),
        hull: hullB,
        span: 0.7,
        axes: null,
        spins: false,
        solids: [{ type: "convex", corners: {} as never, spread: 0, solid: makeBoxSolid("b", 0.25, 0.35, 0.5) }],
      },
    };
    const q = Math.SQRT1_2;
    const from = Float64Array.of(
      0, 0, 0, 0, 0, 0, 1,
      2, 0.5, -0.3, 0, 0, q, q,
      0, 0, 0, 0, 0, 0, 1,
    );
    const to = Float64Array.of(
      0.5, 0.2, 0, 0, 0, 0, 1,
      1.8, -0.4, 0.5, 0, 0, q, q,
      0, 0, 0, 0, q, 0, q,
    );
    const scratch = new Float64Array(3);
    const normal = Float64Array.of(0.6, 0.8, 0);
    const negNormal = Float64Array.of(-0.6, -0.8, 0);
    const wPos = new Float64Array(2);
    const wNeg = new Float64Array(2);
    boundPairWidth(pair, normal, from, to, scratch, wPos);
    boundPairWidth(pair, negNormal, from, to, scratch, wNeg);

    const wBothPos = new Float64Array(2);
    const wBothNeg = new Float64Array(2);
    boundPairWidth(pair, normal, from, to, scratch, wBothPos, wBothNeg);
    assert.deepEqual(wBothPos, wPos);
    assert.deepEqual(wBothNeg, wNeg);
  });

  test("boundPairWidth and boxesStayApart use closed-form box support with 0 hull reads and preserve generic hull fallback (C5/#8330)", (): void => {
    let hullReadsA: number = 0;
    let hullReadsB: number = 0;
    const rawHullA = makeBoxHull(0.5, 0.5, 0.5);
    const rawHullB = makeBoxHull(0.5, 0.5, 0.5);
    const watchHull = (raw: Float64Array, onRead: () => void): Float64Array =>
      new Proxy(raw, {
        get: (target, prop) => {
          if (typeof prop === "string" && /^\d+$/.test(prop)) onRead();
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });
    const hullA = watchHull(rawHullA, () => ++hullReadsA);
    const hullB = watchHull(rawHullB, () => ++hullReadsB);
    const pair: IClearancePair = {
      number: 0,
      type: "apart",
      gap: 0,
      balls: new Float64Array(8),
      common: -1,
      read: null,
      a: {
        link: 0,
        ball: Float64Array.of(0, 0, 0, 1),
        hull: hullA,
        span: 1,
        axes: null,
        spins: false,
        solids: [{ type: "convex", corners: {} as never, spread: 0, solid: makeBoxSolid("a", 0.5, 0.5, 0.5) }],
      },
      b: {
        link: 1,
        ball: Float64Array.of(0, 0, 0, 1),
        hull: hullB,
        span: 1,
        axes: null,
        spins: false,
        solids: [{ type: "convex", corners: {} as never, spread: 0, solid: makeBoxSolid("b", 0.5, 0.5, 0.5) }],
      },
    };
    const scratch = new Float64Array(3);
    const dir = new Float64Array(3);
    const fromOverlap = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0.2, 0.2, 0.2, 0, 0, 0, 1);
    const toOverlap = Float64Array.of(0, 0, 0, 0, 0, 0, 1, -0.2, -0.2, -0.2, 0, 0, 0, 1);
    // Closed-form box support reads 0 hull elements in both boundPairWidth and boxesStayApart.
    boundPairWidth(pair, Float64Array.of(1, 0, 0), fromOverlap, toOverlap, scratch, new Float64Array(2), new Float64Array(2));
    assert.equal(hullReadsA, 0, `expected 0 hullA reads in boundPairWidth for box, got ${hullReadsA}`);
    assert.equal(hullReadsB, 0, `expected 0 hullB reads in boundPairWidth for box, got ${hullReadsB}`);

    // Overlapping axis-aligned boxes test only 3 distinct lines and return false with 0 hull reads.
    assert.equal(boxesStayApart(pair, fromOverlap, toOverlap, 0, dir, scratch), false);
    assert.equal(hullReadsA, 0);
    assert.equal(hullReadsB, 0);

    // Positive control: generic non-box convex hull still projects hull corners in boundPairWidth.
    let genericReads: number = 0;
    const genericPair: IClearancePair = {
      ...pair,
      a: {
        ...pair.a,
        hull: watchHull(rawHullA, () => ++genericReads),
        solids: [{
          type: "convex",
          corners: {} as never,
          spread: 0,
          solid: {
            id: "hull",
            kind: "hull",
            material: "stone",
            points: [],
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
          } as unknown as Exclude<IAutoMovieRigSolid, { readonly kind: "mesh" | "terrain" }>,
        }],
      },
    };
    boundPairWidth(genericPair, Float64Array.of(1, 0, 0), fromOverlap, toOverlap, scratch);
    assert.ok(genericReads > 0, "expected generic hull fallback to read hull corners");

    // Positive control: boxes separated by 2 m along X prove apart.
    const fromApart = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 1);
    const toApart = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 2, 1, 0, 0, 0, 0, 1);
    assert.equal(boxesStayApart(pair, fromApart, toApart, 0.5, dir, scratch), true);

    // Finding 11 & #8330: rotating common carrier (common: 2) watches both hulls and certifies a tight separator.
    let readsA: number = 0;
    let readsB: number = 0;
    const watchedA = watchHull(makeBoxHull(0.5, 0.5, 0.5), () => ++readsA);
    const watchedB = watchHull(makeBoxHull(0.5, 0.5, 0.5), () => ++readsB);
    const commonPair: IClearancePair = {
      ...pair,
      common: 2,
      a: { ...pair.a, hull: watchedA },
      b: { ...pair.b, hull: watchedB },
    };
    const q = Math.SQRT1_2;
    const fromCommon = Float64Array.of(
      0, 0, 0, 0, 0, 0, 1,
      1.1, 0, 0, 0, 0, 0, 1,
      0, 0, 0, 0, 0, 0, 1,
    );
    const toCommon = Float64Array.of(
      0, 0, 0, 0, 0, q, q,
      0, 1.1, 0, 0, 0, q, q,
      0, 0, 0, 0, 0, q, q,
    );
    // Closed-form box support eliminates all 128/256 hull reads (0 reads on both hulls vs 128 + 128 in edbe5f5627f).
    assert.equal(boxesStayApart(commonPair, fromCommon, toCommon, 0.05, dir, scratch), true);
    assert.equal(readsA, 0, `expected 0 hullA reads in boxesStayApart, got ${readsA}`);
    assert.equal(readsB, 0, `expected 0 hullB reads in boxesStayApart, got ${readsB}`);
    // Near overlap under the same rotating common carrier must return false.
    const fromNear = Float64Array.of(
      0, 0, 0, 0, 0, 0, 1,
      1.02, 0, 0, 0, 0, 0, 1,
      0, 0, 0, 0, 0, 0, 1,
    );
    const toNear = Float64Array.of(
      0, 0, 0, 0, 0, q, q,
      0, 1.02, 0, 0, 0, q, q,
      0, 0, 0, 0, 0, q, q,
    );
    assert.equal(boxesStayApart(commonPair, fromNear, toNear, 0.05, dir, scratch), false);

    // Independent correctness on tilted offset boxes: compare closed-form gap at bounds.
    const s45 = AutoMovieGeometryMath.sin(Math.PI / 8);
    const c45 = AutoMovieGeometryMath.cos(Math.PI / 8);
    const tiltedSolidA: Exclude<IAutoMovieRigSolid, { readonly kind: "mesh" | "terrain" }> = {
      id: "ta",
      kind: "box",
      material: "stone",
      halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
      transform: { position: { x: 0.1, y: -0.2, z: 0.05 }, rotation: { x: 0, y: 0, z: s45, w: c45 } },
    };
    const tiltedPair: IClearancePair = {
      ...pair,
      a: { ...pair.a, solids: [{ type: "convex", corners: {} as never, spread: 0, solid: tiltedSolidA }] },
    };
    // Rotated 45 deg about Z: half-width along X is sqrt(2)*0.5 = 0.70710678, center at x=0.1 -> max X = 0.80710678.
    // Box B half-width is 0.5 -> touching at center x = 1.30710678.
    const fromTiltedApart = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1.31, -0.2, 0.05, 0, 0, 0, 1);
    const toTiltedApart = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1.31, 0.4, 0.05, 0, 0, 0, 1);
    assert.equal(boxesStayApart(tiltedPair, fromTiltedApart, toTiltedApart, 0.001, dir, scratch), true);
    const fromTiltedTouch = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1.305, -0.2, 0.05, 0, 0, 0, 1);
    const toTiltedTouch = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1.305, 0.4, 0.05, 0, 0, 0, 1);
    assert.equal(boxesStayApart(tiltedPair, fromTiltedTouch, toTiltedTouch, 0.001, dir, scratch), false);
  });

  test("boxesStayApart refuses relative rotation sweep that penetrates at midpoint despite separated endpoints", (): void => {
    const pair: IClearancePair = {
      number: 0,
      type: "apart",
      gap: 0,
      balls: new Float64Array(8),
      common: -1,
      read: null,
      a: {
        link: 0,
        ball: Float64Array.of(0, 0, 0, 1),
        hull: makeBoxHull(0.5, 0.5, 0.5),
        span: 1,
        axes: null,
        spins: false,
        solids: [{ type: "convex", corners: {} as never, spread: 0, solid: makeBoxSolid("a", 0.5, 0.5, 0.5) }],
      },
      b: {
        link: 1,
        ball: Float64Array.of(0, 0, 0, 1),
        hull: makeBoxHull(0.5, 0.5, 0.5),
        span: 1,
        axes: null,
        spins: false,
        solids: [{ type: "convex", corners: {} as never, spread: 0, solid: makeBoxSolid("b", 0.5, 0.5, 0.5) }],
      },
    };
    const q = Math.SQRT1_2;
    // At t=0 and t=1 both boxes are axis-aligned with 0.1 m gap (> 0.05 need),
    // but box A rotates 90 deg about Z so at t=0.5 its corner reaches 0.7071 m and penetrates box B at x=0.6.
    const fromRot = Float64Array.of(
      0, 0, 0, 0, 0, 0, 1,
      1.1, 0, 0, 0, 0, 0, 1,
    );
    const toRot = Float64Array.of(
      0, 0, 0, 0, 0, q, q,
      1.1, 0, 0, 0, 0, 0, 1,
    );
    assert.equal(
      boxesStayApart(pair, fromRot, toRot, 0.05, new Float64Array(3), new Float64Array(3)),
      false,
    );
  });

  test.each([8, 16])("boundPairWidth allocates zero Float64Arrays and zero rotateVector objects across %i ground and rotated-box spans", (count): void => {
    const s45: number = AutoMovieGeometryMath.sin(Math.PI / 8);
    const c45: number = AutoMovieGeometryMath.cos(Math.PI / 8);
    const rotBox: Exclude<IAutoMovieRigSolid, { readonly kind: "mesh" | "terrain" }> = {
      id: "rot-box",
      kind: "box",
      material: "wood",
      halfExtents: { x: 0.3, y: 0.2, z: 0.4 },
      transform: { position: { x: 0.1, y: -0.2, z: 0.05 }, rotation: { x: 0, y: 0, z: s45, w: c45 } },
    };
    const ground: IClearanceGround = {
      type: "ground",
      solid: {
        kind: "terrain",
        id: "slope",
        material: "soil",
        ground: {
          boundary: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }],
          holes: [],
          rule: { kind: "plane", originHeight: 0, slopeX: 0.1, slopeZ: -0.05 },
        },
      } as unknown as IClearanceGround["solid"],
      height: 0,
      slopeX: 0.1,
      slopeZ: -0.05,
      steep: AutoMovieGeometryMath.hypot(0.1, 1, -0.05),
      bounds: [-5, -5, 5, 5],
      rings: [[{ x: -5, y: -5 }, { x: 5, y: -5 }, { x: 5, y: 5 }, { x: -5, y: 5 }]],
    };
    const hull = makeBoxHull(0.3, 0.2, 0.4);
    const partA = {
      link: 0,
      ball: Float64Array.of(0.1, -0.2, 0.05, 0.6),
      hull,
      span: 0.6,
      axes: null,
      spins: false,
      solids: [{ type: "convex" as const, corners: {} as never, spread: 0, solid: rotBox }],
    };
    const partB = { ...partA, link: 1 };
    const partG = {
      link: 2,
      ball: Float64Array.of(0, 0, 0, Infinity),
      hull: null,
      span: Infinity,
      axes: null,
      spins: false,
      solids: [ground],
    };
    const pairBox: IClearancePair = {
      number: 0, type: "apart", gap: 0.01, balls: new Float64Array(8), common: -1, read: null, a: partA, b: partB,
    };
    const pairGround: IClearancePair = {
      number: 1, type: "apart", gap: 0.01, balls: new Float64Array(8), common: -1, read: null, a: partA, b: partG,
    };
    const normal = Float64Array.of(0.6, 0.8, 0);
    const negNormal = Float64Array.of(-0.6, -0.8, 0);
    const scratch = new Float64Array(3);
    const wPos = new Float64Array(2);
    const wNeg = new Float64Array(2);
    const wRefPos = new Float64Array(2);
    const wRefNeg = new Float64Array(2);
    const from = Float64Array.of(0, 1, 0, 0, 0, 0, 1, 2, 1.2, 0.3, 0, 0, Math.SQRT1_2, Math.SQRT1_2, 0, 0, 0, 0, 0, 0, 1);
    const to = Float64Array.of(0.5, 1.3, 0, 0, 0, 0, 1, 2.2, 1.5, 0.1, 0, 0, Math.SQRT1_2, Math.SQRT1_2, 0, 0, 0, 0, 0, 0, 1);

    const OrigF64 = globalThis.Float64Array;
    let f64Allocs: number = 0;
    const rotSpy = vi.spyOn(AutoMovieGeometryQuaternion, "rotateVector");
    try {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigF64, {
        construct(target, args, newTarget) {
          ++f64Allocs;
          return Reflect.construct(target, args, newTarget);
        },
      });
      for (let i: number = 0; i < count; ++i) {
        to[0] = 0.25 + 0.05 * i;
        const gGap: number = boundPairWidth(pairGround, normal, from, to, scratch, wPos, wNeg);
        assert.ok(gGap > 0 && gGap === Math.min(wPos[0]!, wPos[1]!));
        assert.deepEqual(wNeg, wPos);

        const bGap: number = boundPairWidth(pairBox, normal, from, to, scratch, wPos, wNeg);
        boundPairWidth(pairBox, normal, from, to, scratch, wRefPos);
        boundPairWidth(pairBox, negNormal, from, to, scratch, wRefNeg);
        assert.equal(bGap, Math.min(wRefPos[0]!, wRefPos[1]!));
        assert.deepEqual(wPos, wRefPos);
        assert.deepEqual(wNeg, wRefNeg);
      }
      assert.equal(rotSpy.mock.calls.length, 0, `N=${count}: rotations must write into existing storage`);
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigF64;
      rotSpy.mockRestore();
    }
    assert.equal(f64Allocs, 0, `N=${count}: boundPairWidth must allocate 0 Float64Arrays`);
  });
});
