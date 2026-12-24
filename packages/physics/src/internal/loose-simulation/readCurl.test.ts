import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readCurl } from "./readCurl";
import { turnAbout } from "./turnAbout";

describe("The bend of a flat cord", (): void => {
  /** Two pieces of 0.1 m along x, flat in the plane of x and z, whose second one has turned about an axis. */
  function read(axis: readonly [number, number, number], angle: number): ReturnType<typeof readCurl> {
    const [x, y, z]: readonly number[] = axis.map((value) => value * angle);
    const [cos, sin]: readonly [number, number] = [0.1 * Math.cos(angle), 0.1 * Math.sin(angle)];
    // About z the second piece goes up, about y it goes aside.
    const places: Float64Array = Float64Array.of(0, 0, 0, 0.1, 0, 0, 0.1 + cos, axis[2] * sin, -axis[1] * sin);
    const side = { line: [1, 0, 0], out: [0, 1, 0] };
    return readCurl({ points: [0, 1, 2], pieces: [0, 1], bend: 1, twist: 3, flat: { bend: 400, sides: [side, side] } }, places, Float64Array.of(0, 0, 0, 1, ...turnAbout(x, y, z)));
  }
  function momentOf({ turn, stiffness }: ReturnType<typeof readCurl>): readonly number[] {
    return [0, 1, 2].map((row) => [0, 1, 2].reduce((sum, column) => sum + stiffness[3 * row + column] * turn[column], 0));
  }

  test("is resisted over the flat side by one number and within it by the other", (): void => {
    const [over, within] = [momentOf(read([0, 0, 1], 0.1)), momentOf(read([0, 1, 0], 0.1))];
    for (const [axis, value] of [0, 0, 0.1].entries()) assert.ok(Math.abs(over[axis] - value) < 1e-9, `over, axis ${axis}: ${over[axis]}`);
    for (const [axis, value] of [0, 40, 0].entries()) assert.ok(Math.abs(within[axis] - value) < 1e-9, `within, axis ${axis}: ${within[axis]}`);
  });
});
