import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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

  test("boxesStayApart projects both axis signs in one corner pass, halving hull reads (C5)", (): void => {
    let hullReads: number = 0;
    const rawHullA = makeBoxHull(0.5, 0.5, 0.5);
    const hullA = new Proxy(rawHullA, {
      get: (target, prop) => {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++hullReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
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
        hull: makeBoxHull(0.5, 0.5, 0.5),
        span: 1,
        axes: null,
        spins: false,
        solids: [{ type: "convex", corners: {} as never, spread: 0, solid: makeBoxSolid("b", 0.5, 0.5, 0.5) }],
      },
    };
    const scratch = new Float64Array(3);
    const dir = new Float64Array(3);
    // Measure one single-pass boundPairWidth call for exact axis-count calibration.
    const fromOverlap = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0.2, 0.2, 0.2, 0, 0, 0, 1);
    const toOverlap = Float64Array.of(0, 0, 0, 0, 0, 0, 1, -0.2, -0.2, -0.2, 0, 0, 0, 1);
    boundPairWidth(pair, Float64Array.of(1, 0, 0), fromOverlap, toOverlap, scratch, new Float64Array(2), new Float64Array(2));
    const singleAxisReads: number = hullReads;
    assert.ok(singleAxisReads > 0);

    // Overlapping axis-aligned boxes test all 12 non-zero SAT axes (6 face + 6 cross) and return false.
    hullReads = 0;
    assert.equal(boxesStayApart(pair, fromOverlap, toOverlap, 0, dir, scratch), false);
    // Pre-transforming corners once reads each hull once per endpoint (1 * singleAxisReads vs 12 * singleAxisReads).
    assert.equal(hullReads, singleAxisReads);

    // Positive control: boxes separated by 2 m along X prove apart (including under a rotating common carrier).
    const fromApart = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 1);
    const toApart = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 2, 1, 0, 0, 0, 0, 1);
    assert.equal(boxesStayApart(pair, fromApart, toApart, 0.5, dir, scratch), true);
  });
});
