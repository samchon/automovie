import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsWaySearch } from "./AutoMoviePhysicsWaySearch";

describe("A way past an obstacle", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const ball = (radius: number): AutoMoviePhysicsClearancePreparing.ILink => ({
    parent: -1, line: null,
    solids: [{ kind: "sphere", id: "ball", material: "stone", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
  });
  /** A ball of 0.1 goes 4 metres along x in 2 seconds. One of 0.2 stands at `x`. */
  const search = (x: number, most: number): AutoMoviePhysicsWaySearch.IFound => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [ball(0.1), ball(0.2)] });
    assert.ok(prepared.success);
    const found = AutoMoviePhysicsWaySearch.find({
      bodies: prepared.value, interval: { start: 0, end: 2 }, stages: [{ until: 2, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }] }],
      freedoms: [{ cost: 1 }], slack: 0.01, extra: [], most: 100000,
      pose: (second, [departure = 0], out) => {
        out.set([2 * second - 2, departure, 0, 0, 0, 0, 1, x, 0, 0, 0, 0, 0, 1]);
        return true;
      },
      lean: (_second, _departures, link, _point, out) => out.set([0, link === 0 ? 1 : 0, 0]),
      room: (_second, out) => out.set([-most, most]),
    });
    assert.ok(found.success);
    return found.value;
  };

  test("it leaves its way by little more than both radii and comes back", (): void => {
    const found = search(0, 0.6);
    assert.equal(found.type, "found");
    if (found.type !== "found") return;
    const [curve] = found.departures;
    assert.ok(curve);
    const value = (second: number): number => {
      let piece = 0;
      while (piece + 2 < curve.times.length && (curve.times[piece + 1] ?? Infinity) <= second) piece += 1;
      const u: number = second - (curve.times[piece] ?? 0);
      const [k0 = 0, k1 = 0, k2 = 0, k3 = 0] = curve.coefficients.subarray(4 * piece, 4 * piece + 4);
      return k0 + u * (k1 + u * (k2 + u * k3));
    };
    assert.ok(Math.abs(value(0)) < 1e-12 && Math.abs(value(2)) < 1e-9);
    assert.ok(Math.abs(value(1)) >= 0.3 && Math.abs(value(1)) <= 0.4);
    assert.ok(found.least >= 0.01 - 1e-9);
  });

  test("an obstacle at the end of the way blocks it", (): void => {
    const found = search(1.9, 0.6);
    assert.equal(found.type, "blocked");
    assert.ok(Math.abs(found.missing - 0.2) < 1e-6);
  });

  test("too little room gives no way, with what is missing", (): void => {
    const found = search(0, 0.1);
    assert.equal(found.type, "none");
    assert.ok(found.missing > 0.19 && found.missing < 0.22);
  });
});
