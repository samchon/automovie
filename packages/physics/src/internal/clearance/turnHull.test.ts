import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IClearancePair } from "./IClearancePair";
import type { ITurnedHulls } from "./ITurnedHulls";
import { boundPairWidth } from "./boundPairWidth";
import { turnHull } from "./turnHull";

/** Eight corners of a box as `x, y, z, radius`. */
function corners(hx: number, hy: number, hz: number): Float64Array {
  const out: number[] = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) out.push(sx * hx, sy * hy, sz * hz, 0);
  return Float64Array.from(out);
}

describe("turnHull", (): void => {
  // Link 0 at the origin unturned, link 1 a quarter turn about Z at (2, 0, 0).
  const half: number = Math.SQRT1_2;
  const places: Float64Array = Float64Array.of(
    0, 0, 0, 0, 0, 0, 1,
    2, 0, 0, 0, 0, half, half,
  );

  test("turns a corner into the anchor link and keeps it for the same pose, hull and anchor", (): void => {
    const turned: ITurnedHulls = new WeakMap();
    const hull: Float64Array = Float64Array.of(1, 0, 0, 0.25);
    const kept: Float64Array = turnHull(turned, places, 1, 0, hull);
    // A quarter turn takes (1, 0, 0) to (0, 1, 0); the link stands at x = 2.
    assert.ok(Math.abs(kept[0]! - 2) < 1e-12 && Math.abs(kept[1]! - 1) < 1e-12 && Math.abs(kept[2]!) < 1e-12);
    assert.ok(kept[3]! >= 1, "the fourth number is the size that bounds the rounding");
    assert.equal(turnHull(turned, places, 1, 0, hull), kept);
    assert.notEqual(turnHull(turned, places, 1, 1, hull), kept);
    assert.notEqual(turnHull(turned, places.slice(), 1, 0, hull), kept);
    assert.notEqual(turnHull(turned, places, 1, 0, hull.slice()), kept);
  });

  test("turns a hull that two links share by the pose of each link", (): void => {
    const turned: ITurnedHulls = new WeakMap();
    const hull: Float64Array = Float64Array.of(1, 0, 0, 0);
    const first: Float64Array = turnHull(turned, places, 0, 0, hull);
    const second: Float64Array = turnHull(turned, places, 1, 0, hull);
    assert.ok(Math.abs(first[0]! - 1) < 1e-12 && Math.abs(first[1]!) < 1e-12);
    assert.ok(Math.abs(second[0]! - 2) < 1e-12 && Math.abs(second[1]! - 1) < 1e-12);
    assert.equal(turnHull(turned, places, 0, 0, hull), first);
  });

  test.each([8, 16])("keeps every width of %i directions bit for bit and reads each hull once per pose", (count): void => {
    const reads: { count: number } = { count: 0 };
    const watched = (raw: Float64Array): Float64Array =>
      new Proxy(raw, {
        get: (target, key) => {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads.count;
          const value: unknown = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    const part = (link: number, hull: Float64Array) => ({
      link,
      ball: Float64Array.of(0, 0, 0, 1),
      hull,
      span: 1,
      axes: null,
      spins: false,
      solids: [{
        type: "convex" as const,
        corners: {} as never,
        spread: 0,
        solid: {
          id: "hull", kind: "hull", material: "stone", points: [],
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        } as unknown as Exclude<IAutoMovieRigSolid, { readonly kind: "mesh" | "terrain" }>,
      }],
    });
    const pair = (a: Float64Array, b: Float64Array): IClearancePair => ({
      number: 0, type: "apart", gap: 0, balls: new Float64Array(8), common: -1, read: null,
      a: part(0, a), b: part(1, b),
    });
    const plain: IClearancePair = pair(corners(0.4, 0.3, 0.2), corners(0.2, 0.3, 0.4));
    const counted: IClearancePair = pair(watched(corners(0.4, 0.3, 0.2)), watched(corners(0.2, 0.3, 0.4)));
    const to: Float64Array = places.slice();
    to[7] = 2.5;
    const scratch: Float64Array = new Float64Array(3);
    const directions: Float64Array[] = Array.from({ length: count }, (_, k) =>
      Float64Array.of(1, k / count, -k / (2 * count)));
    const turned: ITurnedHulls = new WeakMap();
    let afterFirst: number = 0;
    for (const [at, direction] of directions.entries()) {
      const expected = new Float64Array(2);
      const reverse = new Float64Array(2);
      boundPairWidth(plain, direction, places, to, scratch, expected, reverse);
      const actual = new Float64Array(2);
      const actualReverse = new Float64Array(2);
      boundPairWidth(counted, direction, places, to, scratch, actual, actualReverse, turned);
      assert.deepEqual(actual, expected);
      assert.deepEqual(actualReverse, reverse);
      const single = boundPairWidth(counted, direction, places, to, scratch, undefined, undefined, turned);
      assert.equal(single, boundPairWidth(plain, direction, places, to, scratch));
      if (at === 0) afterFirst = reads.count;
    }
    assert.ok(afterFirst > 0);
    // Later directions read no hull coordinate again.
    assert.equal(reads.count, afterFirst);
  });
});
