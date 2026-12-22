import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { readWindElementForce } from "../wind/readWindElementForce";
import { prepareGarmentWind } from "./prepareGarmentWind";

const INTERVAL: number = 0.02;
const air: IAutoMovieVector3 = { x: 1, y: 3, z: -2 };
const velocity: IAutoMovieVector3 = { x: 0.5, y: -1, z: 0.25 };

/** A right triangle facing +Z that moves as one. */
function prepare(drag: number, lift: number) {
  const positions: Float64Array = Float64Array.of(0, 0, 0, 0.3, 0, 0, 0, 0.2, 0);
  const wind = prepareGarmentWind({
    indices: [0, 1, 2], positions, interval: INTERVAL,
    velocities: Float64Array.from([0, 1, 2].flatMap(() => [velocity.x, velocity.y, velocity.z])),
    aerodynamics: { wind: { mean: air }, drag, lift, twoSided: true },
    field: { peak: Infinity, at: () => air },
  });
  wind.begin(0);
  return { positions, term: wind.term };
}

describe("prepareGarmentWind", () => {
  it("loads each corner with a third of the face's drag and lift while its velocity lasts", () => {
    // Blown nearly along the face, where both laws act.
    const { positions, term } = prepare(1.2, 0.7);
    for (let i: number = 0; i < 9; i += 3) {
      positions[i]! += INTERVAL * velocity.x;
      positions[i + 1]! += INTERVAL * velocity.y;
      positions[i + 2]! += INTERVAL * velocity.z;
    }
    const gradient: Float64Array = new Float64Array(9);
    term.force(gradient);
    const force: IAutoMovieVector3 = readWindElementForce({
      area: 0.03, normal: { x: 0, y: 0, z: 1 }, velocity, air, drag: 1.2, lift: 0.7, twoSided: true,
    });
    for (const [i, value] of gradient.entries()) {
      const expected: number = -INTERVAL * INTERVAL * [force.x, force.y, force.z][i % 3]! / 3;
      assert.ok(nclose(value, expected, 1e-12), `${i}: ${value} vs ${expected}`);
    }
  });

  it("differentiates its own energy twice", () => {
    const { positions, term } = prepare(1.2, 0.7);
    const gradient = (): Float64Array => {
      const row: Float64Array = new Float64Array(9);
      term.force(row);
      return row;
    };
    const tangent: Map<string, number> = new Map();
    term.stiffen((row, column, values) => {
      const key: string = `${row}:${column}`;
      tangent.set(key, (tangent.get(key) ?? 0) + values[0]!);
    });
    assert.equal(tangent.size, 6);
    const step: number = 1e-3;
    const start: Float64Array = gradient();
    const low: number = term.energy();
    positions[3]! += step;
    const pushed: Float64Array = gradient();
    // Quadratic, so the mean of both gradients is the exact slope.
    assert.ok(nclose((term.energy() - low) / step, (start[3]! + pushed[3]!) / 2, 1e-10));
    for (const [key, i] of [["1:0", 0], ["1:1", 3], ["2:1", 6]] as const)
      assert.ok(nclose((pushed[i]! - start[i]!) / step, tangent.get(key)!, 1e-10), key);
  });
});
