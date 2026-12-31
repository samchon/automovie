import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IWayKey } from "./IWayKey";
import { writeDepartures } from "./writeDepartures";

test("a departure stores the key times at which it changes and reads as if it stored every one", (): void => {
  for (const count of [8, 16]) {
    // Still throughout, one step up and down again, and another value at every key.
    const values = [
      (): number => 0,
      (i: number): number => (i >= 3 && i <= 5 ? 0.5 : 0),
      (i: number): number => i / 4,
    ];
    const keys: IWayKey[] = Array.from({ length: count + 1 }, (_, i) => ({
      second: i,
      departures: Float64Array.from(values, (value) => value(i)),
    }));
    const [still, stepped, moving] = writeDepartures(keys);

    assert.deepEqual([...still!.times], [0, count]);
    assert.deepEqual([...stepped!.times], [0, 2, 3, 5, 6, count]);
    assert.equal(stepped!.coefficients.length, 4 * 5);
    assert.equal(moving!.times.length, count + 1);

    // The ease of a smooth step between the two values around a second, with the rate 0 at both.
    const read = new Float64Array(1);
    for (let eighth = 0; eighth <= 8 * count; ++eighth) {
      const second = eighth / 8;
      const from = Math.min(count - 1, Math.floor(second));
      const part = second - from;
      const share = part * part * (3 - 2 * part);
      for (const [k, curve] of [still!, stepped!, moving!].entries()) {
        const expected = values[k]!(from) + share * (values[k]!(from + 1) - values[k]!(from));
        for (const side of ["left", "right"] as const) {
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, read);
          assert.ok(Math.abs(read[0]! - expected) < 1e-12, `${k} at ${second}: ${read[0]} for ${expected}`);
        }
      }
    }
  }
});
